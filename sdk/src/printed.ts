import { decodeInvoice } from "../../core/bolt11.js";
import {
  type Bound,
  bindInvoice,
  type CallbackInvoice,
  callbackFor,
  type PayRequest,
  payRequestUrl,
  readVerify,
  refuseForeignVerify,
  refuseUnlessItTakes,
  refuseUnlessOpen,
  walletKeyOf,
} from "../../core/lnurl.js";
import { SellerWalletError } from "../../core/refusal.js";
import { askTheWallet, type ShownInvoice, type Watched, watchInvoice } from "./page.js";
import { type NostrReceipts, nostrReceiptRequestFor } from "./receipt.js";

const ANSWER_WITHIN_MS = 15_000;
const PROOF_TRIES = 10;
const PROOF_TRY_EVERY_MS = 3000;
const LONG_OVER_MS = 24 * 3_600_000;

/** What a printed QR says, all of it in the part of the link no server is sent */
export interface PrintedCode {
  /** The Lightning address the payer's phone asks for an invoice */
  lightningAddress: string;

  leastMsat: number;
  mostMsat: number;

  /** From `randomId`, because it tells you which label was paid and nobody else anything */
  id: string;

  /** Where the wallet leaves its receipt, null to ask for none */
  nostrReceipts: NostrReceipts | null;
}

/** What a phone tells the shop, first before it is paid and then again with the preimage */
export interface PrintedPayment extends ShownInvoice {
  printedCodeId: string;
  nostrReceiptRequest: string | null;
  preimage: string | null;
}

/** What your page brings to a printed payment */
export interface PrintedPaymentOptions {
  /** Show the payer this invoice */
  show: (invoice: ShownInvoice) => void;

  /**
   * Send this to your shop, which hands it to `expectPrintedPayment` while
   * `preimage` is null and to `recordPrintedPayment` once it is not. Pass on what
   * `recordPrintedPayment` answered. `expectPrintedPayment` answers nothing, so say "recorded" for
   * it. The payment never waits for this, so the shop may be down
   */
  tellShop: (payment: PrintedPayment) => Promise<"recorded" | "refused" | "try-again">;

  /** Where an unfinished payment is remembered, `localStorage` by default */
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;

  /** Abort it to stop watching */
  signal?: AbortSignal;
}

/**
 * The link to print, which never expires. `page` is a static page of yours. Throws
 * `SellerWalletError` for an address or a range nobody could pay, and it does not ask the wallet
 */
export function printedLink(page: string, printed: PrintedCode): string {
  payRequestUrl(printed.lightningAddress);
  if (!isPayable(printed)) {
    throw new SellerWalletError(
      "amount-not-accepted",
      `nobody can pay from ${printed.leastMsat} to ${printed.mostMsat} msat`,
    );
  }
  const link = new URL(page);
  link.hash = new URLSearchParams([
    ["lightningAddress", printed.lightningAddress],
    ["leastMsat", String(printed.leastMsat)],
    ["mostMsat", String(printed.mostMsat)],
    ["id", printed.id],
    ...(printed.nostrReceipts === null ? [] : [["shopId", printed.nostrReceipts.shopId]]),
    ...(printed.nostrReceipts?.relays ?? []).map((relay) => ["relay", relay]),
  ]).toString();

  return link.toString();
}

/** What the link in the address bar says, null when it is not a printed one */
export function readPrintedLink(link: string): PrintedCode | null {
  const said = new URLSearchParams(new URL(link).hash.slice(1));
  const lightningAddress = said.get("lightningAddress");
  const id = said.get("id");
  const leastMsat = Number(said.get("leastMsat"));
  const mostMsat = Number(said.get("mostMsat"));
  const shopId = said.get("shopId");
  const nostrReceipts = shopId ? { shopId, relays: said.getAll("relay") } : null;

  return lightningAddress && id && isPayable({ leastMsat, mostMsat })
    ? { lightningAddress, leastMsat, mostMsat, id, nostrReceipts }
    : null;
}

function isPayable({ leastMsat, mostMsat }: Pick<PrintedCode, "leastMsat" | "mostMsat">): boolean {
  return (
    Number.isSafeInteger(leastMsat) &&
    Number.isSafeInteger(mostMsat) &&
    leastMsat > 0 &&
    mostMsat >= leastMsat
  );
}

/**
 * Pay a printed code from the payer's phone. The invoice comes from the
 * recipient's own wallet and is checked here, so the shop does not have to answer
 */
export async function startPrintedPayment(
  printed: PrintedCode,
  amountMsat: number,
  options: PrintedPaymentOptions,
): Promise<Watched> {
  if (amountMsat < printed.leastMsat || amountMsat > printed.mostMsat) {
    throw new SellerWalletError(
      "amount-not-accepted",
      `this code does not take ${amountMsat} msat`,
    );
  }
  const { bolt11, verifyUrl, nostrReceiptRequest } = await mintOnThePhone(printed, amountMsat);
  const payment = {
    printedCodeId: printed.id,
    bolt11,
    verifyUrl,
    nostrReceiptRequest,
    preimage: null,
  };

  return follow(printed, payment, options);
}

/**
 * Pick up a payment this phone left unfinished, for a payer who paid in a wallet app
 * and opened the link again. Null when there is none, or when its invoice ran out over a
 * day ago and the wallet, asked once more, does not prove it paid
 */
export async function resumePrintedPayment(
  printed: PrintedCode,
  options: PrintedPaymentOptions,
): Promise<Watched | null> {
  const memory = memoryOf(printed, options);
  const left = memory.recall();
  if (left === null) {
    return null;
  }
  if (left.preimage !== null) {
    void handOver(printed, left, options);
    return { state: "paid", preimage: left.preimage };
  }
  const { paymentHash, expiresAtSecs } = decodeInvoice(left.bolt11);
  if (paymentHash === null || expiresAtSecs === null) {
    memory.forget(left);
    return null;
  }
  if (Date.now() < expiresAtSecs * 1000 + LONG_OVER_MS) {
    return follow(printed, left, options);
  }

  const heard = await askTheWallet(left.verifyUrl, paymentHash, options.signal);
  if (heard.said === "paid") {
    return proven(printed, left, heard.preimage, options);
  }
  if (heard.said === "unpaid") {
    memory.forget(left);
  }

  return null;
}

async function follow(
  printed: PrintedCode,
  payment: PrintedPayment,
  options: PrintedPaymentOptions,
): Promise<Watched> {
  const memory = memoryOf(printed, options);
  const { bolt11, verifyUrl } = payment;
  memory.keep(payment);
  void told(payment, options);
  options.show({ bolt11, verifyUrl });

  const watched = await watchInvoice({ bolt11, verifyUrl }, { signal: options.signal });
  if (watched.state === "paid") {
    return proven(printed, payment, watched.preimage, options);
  }
  if (watched.state === "expired") {
    memory.forget(payment);
  }

  return watched;
}

function proven(
  printed: PrintedCode,
  payment: PrintedPayment,
  preimage: string | null,
  options: PrintedPaymentOptions,
): Watched {
  const proof = { ...payment, preimage };
  memoryOf(printed, options).keep(proof);
  void handOver(printed, proof, options);

  return { state: "paid", preimage };
}

async function handOver(
  printed: PrintedCode,
  proof: PrintedPayment,
  options: PrintedPaymentOptions,
): Promise<void> {
  for (let tried = 0; tried < PROOF_TRIES && !options.signal?.aborted; tried += 1) {
    if ((await told(proof, options)) !== "try-again") {
      memoryOf(printed, options).forget(proof);
      return;
    }
    await new Promise((waited) => setTimeout(waited, PROOF_TRY_EVERY_MS));
  }
}

async function told(
  payment: PrintedPayment,
  options: PrintedPaymentOptions,
): Promise<"recorded" | "refused" | "try-again"> {
  try {
    return await options.tellShop(payment);
  } catch {
    return "try-again";
  }
}

async function mintOnThePhone(
  { lightningAddress, id, nostrReceipts }: PrintedCode,
  amountMsat: number,
): Promise<Bound> {
  const pay = await fetched<PayRequest>(payRequestUrl(lightningAddress));
  refuseUnlessItTakes(lightningAddress, pay, amountMsat);
  const asked =
    nostrReceipts === null || walletKeyOf(pay) === null
      ? null
      : nostrReceiptRequestFor(nostrReceipts, amountMsat, id);
  const invoice = await fetched<CallbackInvoice>(callbackFor(pay, amountMsat, asked));
  const bound = bindInvoice(lightningAddress, pay, invoice, amountMsat, asked);
  refuseForeignVerify(bound);
  refuseUnlessOpen(bound, readVerify(await fetched<unknown>(bound.verifyUrl)));

  return bound;
}

async function fetched<T>(url: string): Promise<T> {
  try {
    const answer = await fetch(url, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
    });

    return (await answer.json()) as T;
  } catch (cause: unknown) {
    throw new SellerWalletError("unreachable", String(cause));
  }
}

function memoryOf({ lightningAddress, id }: PrintedCode, options: PrintedPaymentOptions) {
  const slot = `thunder-bridge:${lightningAddress}:${id}`;
  const storage = () => options.storage ?? globalThis.localStorage;
  const recall = () => quietly(() => paymentIn(storage().getItem(slot)));

  return {
    recall,
    keep: (payment: PrintedPayment) =>
      quietly(() => storage().setItem(slot, JSON.stringify(payment))),
    forget: (payment: PrintedPayment) => {
      if (recall()?.bolt11 === payment.bolt11) {
        quietly(() => storage().removeItem(slot));
      }
    },
  };
}

function paymentIn(kept: string | null): PrintedPayment | null {
  const payment = JSON.parse(kept ?? "null") as PrintedPayment | null;

  return payment !== null && decodeInvoice(payment.bolt11).paymentHash !== null ? payment : null;
}

function quietly<T>(use: () => T): T | null {
  try {
    return use();
  } catch {
    return null;
  }
}
