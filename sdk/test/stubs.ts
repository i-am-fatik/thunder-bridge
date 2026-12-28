import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes } from "../../core/bytes.js";
import type { WalletFetch } from "../../core/outbound.js";
import { sha256Hex } from "../../core/sha256.js";
import { type NostrEvent, publicKeyFor, signEvent } from "../src/nostr";
import { bolt11 } from "./encode";

export const LIGHTNING_ADDRESS = "shop@wallet.example.com";
export const METADATA = JSON.stringify([["text/identifier", LIGHTNING_ADDRESS]]);
export const EXPIRES_IN_SECS = 600;

const ORIGIN = "https://wallet.example.com";

export interface Issued {
  bolt11: string;
  verifyUrl: string;
  paymentHash: string;
  preimage: string;
  settled: boolean;
  answers: (() => Response) | null;
}

export function hashed(preimage: string): string {
  return bytesToHex(sha256(hexToBytes(preimage)));
}

export class StubWallet {
  readonly issued: Issued[] = [];
  readonly contacted: string[] = [];
  readonly questions: string[] = [];
  repeats: Issued | null = null;
  down = false;
  walletKey: string | null = null;
  readonly nostrReceiptRequests: (string | null)[] = [];
  committing: (nostrReceiptRequest: string | null) => string = (request) => request ?? METADATA;

  readonly walletFetch: WalletFetch = async (url) => this.answer(url);

  issue(amountMsat: number, committed = METADATA, expirySecs = EXPIRES_IN_SECS): Issued {
    const number = this.issued.length + 1;
    const preimage = number.toString(16).padStart(64, "0");
    const paymentHash = hashed(preimage);
    const issued: Issued = {
      bolt11: bolt11({
        paymentHash,
        amountMsat,
        descriptionHash: sha256Hex(committed),
        expirySecs,
      }),
      verifyUrl: `${ORIGIN}/verify/${number}`,
      paymentHash,
      preimage,
      settled: false,
      answers: null,
    };
    this.issued.push(issued);

    return issued;
  }

  answer(url: string): Response {
    const asked = new URL(url);
    this.contacted.push(asked.host);
    if (this.down) {
      throw new TypeError("nobody is there");
    }
    if (asked.pathname.startsWith("/.well-known/")) {
      return Response.json({
        tag: "payRequest",
        callback: `${ORIGIN}/pay`,
        metadata: METADATA,
        minSendable: 1000,
        maxSendable: 100_000_000,
        ...(this.walletKey === null ? {} : { allowsNostr: true, nostrPubkey: this.walletKey }),
      });
    }
    if (asked.pathname === "/pay") {
      const request = asked.searchParams.get("nostr");
      this.nostrReceiptRequests.push(request);
      const { bolt11: pr, verifyUrl } =
        this.repeats ??
        this.issue(Number(asked.searchParams.get("amount")), this.committing(request));
      return Response.json({ pr, verify: verifyUrl });
    }

    this.questions.push(asked.pathname);
    const one = this.issued.find((issued) => issued.verifyUrl === url);
    if (one === undefined) {
      return Response.json({ status: "ERROR", reason: "not found" });
    }
    return (
      one.answers?.() ??
      Response.json({
        settled: one.settled,
        preimage: one.settled ? one.preimage : null,
        pr: one.bolt11,
      })
    );
  }
}

export function aKey(): { secret: string; key: string } {
  const secret = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));

  return { secret, key: publicKeyFor(secret) };
}

export function aReceipt(
  signedWith: string,
  shopId: string,
  invoice: Issued,
  request: string,
  more: { preimage?: string | null; at?: number } = {},
): NostrEvent {
  const { preimage = invoice.preimage, at = Date.now() / 1000 } = more;

  return signEvent(signedWith, {
    kind: 9735,
    tags: [
      ["p", shopId],
      ["bolt11", invoice.bolt11],
      ["description", request],
      ...(preimage === null ? [] : [["preimage", preimage]]),
    ],
    content: "",
    created_at: Math.floor(at),
  });
}

interface Filter {
  kinds: number[];
  authors: string[];
  "#p": string[];
  since: number;
  until?: number;
  limit?: number;
}

export class StubRelays {
  readonly held = new Map<string, NostrEvent[]>();
  readonly asked: { relay: string; filter: Filter }[] = [];
  readonly down = new Set<string>();
  atMost = 500;
  closesAtOnce = false;

  publish(relay: string, event: NostrEvent) {
    this.held.set(relay, [...(this.held.get(relay) ?? []), event]);
  }

  answer(relay: string, filter: Filter): NostrEvent[] {
    this.asked.push({ relay, filter });

    return (this.held.get(relay) ?? [])
      .filter(
        (event) =>
          filter.kinds.includes(event.kind) &&
          filter.authors.includes(event.pubkey) &&
          event.tags.some(([tag, value]) => tag === "p" && filter["#p"].includes(value as string)) &&
          event.created_at >= filter.since &&
          event.created_at <= (filter.until ?? Infinity),
      )
      .sort((one, other) => other.created_at - one.created_at)
      .slice(0, Math.min(this.atMost, filter.limit ?? Infinity));
  }

  socket() {
    const relays = this;

    return class extends EventTarget {
      constructor(readonly url: string) {
        super();
        queueMicrotask(() =>
          this.dispatchEvent(new Event(relays.down.has(url) ? "error" : "open")),
        );
      }

      send(frame: string) {
        const [, name, filter] = JSON.parse(frame);
        const frames = relays.answer(this.url, filter).map((event) => ["EVENT", name, event]);
        for (const said of [...frames, ["EOSE", name]]) {
          this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(said) }));
        }
      }

      close() {
        if (relays.closesAtOnce) this.dispatchEvent(new Event("close"));
      }
    };
  }
}
