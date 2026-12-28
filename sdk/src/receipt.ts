import { decodeInvoice } from "../../core/bolt11.js";
import { bytesToHex } from "../../core/bytes.js";
import { sha256Hex } from "../../core/sha256.js";
import { type NostrEvent, publicKeyFor, signEvent, verifyEvent } from "./nostr.js";

const REQUEST_KIND = 9734;
const RECEIPT_KIND = 9735;
const KEY_BYTES = 32;
const FEWEST_RELAYS = 3;
const PAGES = 10;
const RECEIPTS_PER_READ = 120;
const ANSWER_WITHIN_MS = 8000;

/** Where a wallet leaves its receipts for you, all of it public */
export interface NostrReceipts {
  /** From `randomShopId`, it only names you and opens nothing */
  shopId: string;

  /** Three or more, as `wss` URLs, because relays drop and refuse receipts */
  relays: string[];
}

export interface Receipt {
  bolt11: string;
  paymentHash: string;
  amountMsat: number;
  expiresAtSecs: number;
  request: string;
  commitsToRequest: boolean;
  preimage: string | null;
  event: NostrEvent;
}

/**
 * A `shopId` for `NostrReceipts`, made once. Its private half is thrown away here,
 * because nothing ever has to be signed or read with it
 */
export function randomShopId(): string {
  return publicKeyFor(oneTimeKey());
}

export function refuseUnlessReadable({ shopId, relays }: NostrReceipts): void {
  if (!/^[0-9a-f]{64}$/.test(shopId)) {
    throw new Error("shopId has to be the 64 hex characters randomShopId gave you");
  }
  if (new Set(relays).size < FEWEST_RELAYS || !relays.every((relay) => /^wss:\/\//.test(relay))) {
    throw new Error(`receipts need at least ${FEWEST_RELAYS} different wss relays`);
  }
}

export function nostrReceiptRequestFor(
  { shopId, relays }: NostrReceipts,
  amountMsat: number,
  id: string,
): string {
  return JSON.stringify(
    signEvent(oneTimeKey(), {
      kind: REQUEST_KIND,
      tags: [
        ["p", shopId],
        ["amount", String(amountMsat)],
        ["relays", ...relays],
      ],
      content: id,
      created_at: Math.floor(Date.now() / 1000),
    }),
  );
}

/**
 * The id of the printed code a receipt request was made for, null unless it names this shop and
 * this amount. For an order's request it is a random id that no printed code has. Whoever wrote
 * the request is checked apart, by `isSignedRequest`
 */
export function printedCodeIdOf(
  request: string,
  shopId: string,
  amountMsat: number,
): string | null {
  const asked = eventIn(request);

  return asked !== null &&
    asked.kind === REQUEST_KIND &&
    tagOf(asked, "p") === shopId &&
    tagOf(asked, "amount") === String(amountMsat)
    ? asked.content
    : null;
}

export function isSignedRequest(request: string): boolean {
  const asked = eventIn(request);

  return asked !== null && verifyEvent(asked);
}

export function readReceipt(event: NostrEvent, decode = decodeInvoice): Receipt | null {
  const bolt11 = tagOf(event, "bolt11");
  const request = tagOf(event, "description");
  if (event.kind !== RECEIPT_KIND || bolt11 === null || request === null) {
    return null;
  }
  const { paymentHash, amountMsat, expiresAt, descriptionHash } = decode(bolt11);
  if (paymentHash === null || amountMsat === null || expiresAt === null) {
    return null;
  }

  return {
    bolt11,
    paymentHash,
    amountMsat,
    expiresAtSecs: expiresAt,
    request,
    commitsToRequest: descriptionHash === sha256Hex(request),
    preimage: tagOf(event, "preimage"),
    event,
  };
}

export function isSignedBy(walletKey: string, { event }: Receipt): boolean {
  return event.pubkey === walletKey && verifyEvent(event);
}

/**
 * The newest receipts a relay holds for this shop inside a window, in unix seconds, up to
 * a bound. `answered` is false when it fell silent. `readToSecs` is where to go on when older
 * ones may be left, and null when the window was read to its end
 */
export function receiptsAt(
  relay: string,
  shopId: string,
  walletKey: string,
  { sinceSecs, untilSecs }: { sinceSecs: number; untilSecs: number | null },
): Promise<{ events: NostrEvent[]; answered: boolean; readToSecs: number | null }> {
  const filter = {
    kinds: [RECEIPT_KIND],
    authors: [walletKey],
    "#p": [shopId],
    since: sinceSecs,
    limit: RECEIPTS_PER_READ,
  };

  return new Promise((settle) => {
    const found = new Map<string, NostrEvent>();
    const socket = new WebSocket(relay);
    let upTo = untilSecs ?? Number.MAX_SAFE_INTEGER;
    let pages = 0;
    let onThisPage: number[] = [];
    let foundBefore = 0;

    const askForPage = () => {
      pages += 1;
      onThisPage = [];
      foundBefore = found.size;
      const older = upTo === Number.MAX_SAFE_INTEGER ? {} : { until: upTo };
      socket.send(JSON.stringify(["REQ", "receipts", { ...filter, ...older }]));
    };
    const end = (answered: boolean, readToSecs: number | null) => {
      clearTimeout(late);
      settle({ events: [...found.values()], answered, readToSecs });
      socket.close();
    };
    const late = setTimeout(() => end(false, null), ANSWER_WITHIN_MS);

    socket.addEventListener("open", askForPage);
    socket.addEventListener("error", () => end(false, null));
    socket.addEventListener("close", () => end(false, null), { once: true });
    socket.addEventListener("message", ({ data }) => {
      const [said, , event] = frameIn(data);
      if (said === "CLOSED") {
        end(false, null);
      }
      if (said === "EVENT" && isEvent(event) && isBetween(sinceSecs, upTo, event.created_at)) {
        found.set(event.id, event);
        onThisPage.push(event.created_at);
      }
      const isFull = found.size >= RECEIPTS_PER_READ;
      if (said !== "EOSE" && !isFull) {
        return;
      }
      if (onThisPage.length === 0) {
        end(true, null);
        return;
      }
      const oldest = Math.min(...onThisPage);
      const stoodStill = oldest === upTo && (isFull || found.size === foundBefore);
      upTo = stoodStill ? oldest - 1 : oldest;
      if (isFull || pages === PAGES) {
        end(true, upTo);
      } else {
        askForPage();
      }
    });
  });
}

function isBetween(from: number, to: number, at: number): boolean {
  return at >= from && at <= to;
}

function oneTimeKey(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));
}

function tagOf(event: NostrEvent, name: string): string | null {
  return event.tags.find(([tag]) => tag === name)?.[1] ?? null;
}

function eventIn(text: string): NostrEvent | null {
  try {
    const said: unknown = JSON.parse(text);
    return isEvent(said) ? said : null;
  } catch {
    return null;
  }
}

function frameIn(data: unknown): unknown[] {
  try {
    const said: unknown = JSON.parse(String(data));
    return Array.isArray(said) ? said : [];
  } catch {
    return [];
  }
}

function isEvent(said: unknown): said is NostrEvent {
  const { id, pubkey, sig, content, tags, kind, created_at } = Object(said) as NostrEvent;

  return (
    [id, pubkey, sig, content].every((text) => typeof text === "string") &&
    [kind, created_at].every(Number.isSafeInteger) &&
    Array.isArray(tags) &&
    tags.every((tag) => Array.isArray(tag) && tag.every((part) => typeof part === "string"))
  );
}
