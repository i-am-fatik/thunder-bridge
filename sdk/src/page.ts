import { decodeInvoice, preimageMatchesHash } from "../../core/bolt11.js";
import { readVerify } from "../../core/lnurl.js";

const PACE_MS = 3000;
const SLOWEST_MS = 30_000;
const LONGEST_LIMIT_MS = 3_600_000;
const ANSWER_WITHIN_MS = 8000;
const UNREADABLE_BEFORE_THE_SHOP = 3;

/** The invoice a page shows and where its wallet answers for it */
export interface ShownInvoice {
  bolt11: string;
  verifyUrl: string;
}

/** What a watch may use besides the wallet */
export interface WatchOptions {
  /**
   * Ask your shop whether this order is paid. It is used once the wallet gave
   * three answers in a row that this page could not read. Null says nobody knows yet
   */
  askShop?: () => Promise<boolean | null>;

  /** Abort it to stop watching */
  signal?: AbortSignal;
}

/**
 * How a watch ended. The preimage is the proof to hand your shop, and it is null
 * when the shop itself said the order is paid
 */
export type Watched =
  | { state: "paid"; preimage: string | null }
  | { state: "expired" }
  | { state: "stopped" };

type Heard =
  | { said: "paid"; preimage: string | null }
  | { said: "unpaid" }
  | { said: "unproven" }
  | { said: "unreadable" }
  | { said: "slow-down"; forMs: number | null };

/**
 * Watch one invoice from the payer's page, by asking the recipient's own wallet
 * every three seconds and proving what it answers. A hidden page asks nothing, and
 * one that is shown again asks at once. A wallet that answers 429 is left alone for as long as
 * its `Retry-After` says, an hour at most, or for 6 to 30 seconds when it names no
 * time. An invoice is "expired" only once the wallet, or
 * your shop, still says it is unpaid after it ran out.
 *
 * "paid" here is what the payer sees. Your shop decides on the preimage alone
 */
export async function watchInvoice(
  invoice: ShownInvoice,
  options: WatchOptions = {},
): Promise<Watched> {
  const { paymentHash, expiresAtSecs } = decodeInvoice(invoice.bolt11);
  if (paymentHash === null || expiresAtSecs === null) {
    throw new Error("this invoice cannot be decoded, so nothing could prove it paid");
  }

  const { askShop, signal } = options;
  let unreadable = 0;
  let limitedFor = PACE_MS;
  let askWalletAt = 0;

  while (!signal?.aborted) {
    await shown(signal);
    if (signal?.aborted) {
      break;
    }

    const askedAt = Date.now();
    const walletMayBeAsked = askedAt >= askWalletAt;
    const heard = walletMayBeAsked
      ? await askTheWallet(invoice.verifyUrl, paymentHash, signal)
      : null;
    if (heard?.said === "paid") {
      return { state: "paid", preimage: heard.preimage };
    }
    if (heard?.said === "slow-down") {
      limitedFor = Math.min(limitedFor * 2, SLOWEST_MS);
      askWalletAt = Date.now() + (heard.forMs ?? limitedFor);
    } else if (heard !== null) {
      limitedFor = PACE_MS;
      unreadable = heard.said === "unreadable" ? unreadable + 1 : 0;
    }

    const throughTheShop = askShop !== undefined && unreadable >= UNREADABLE_BEFORE_THE_SHOP;
    const shopSaysPaid = throughTheShop ? await askShop().catch(() => null) : null;
    if (shopSaysPaid) {
      return { state: "paid", preimage: null };
    }
    if (throughTheShop && walletMayBeAsked) {
      askWalletAt = Math.max(askWalletAt, askedAt + SLOWEST_MS);
    }

    const answeredUnpaid = heard?.said === "unpaid" || shopSaysPaid === false;
    if (answeredUnpaid && askedAt >= expiresAtSecs * 1000) {
      return { state: "expired" };
    }
    const nextAt = askedAt + PACE_MS;
    await until(throughTheShop ? nextAt : Math.max(nextAt, askWalletAt), signal);
  }

  return { state: "stopped" };
}

export async function askTheWallet(
  verifyUrl: string,
  paymentHash: string,
  signal?: AbortSignal,
): Promise<Heard> {
  try {
    const capped = AbortSignal.timeout(ANSWER_WITHIN_MS);
    const answer = await fetch(verifyUrl, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: signal === undefined ? capped : AbortSignal.any([signal, capped]),
    });
    if (answer.status === 429) {
      return { said: "slow-down", forMs: retryAfterOf(answer.headers) };
    }

    const { settled, preimage } = readVerify(await answer.json());
    if (settled === null) {
      return { said: "unreadable" };
    }

    if (!settled) {
      return { said: "unpaid" };
    }

    return preimage !== null && preimageMatchesHash(preimage, paymentHash)
      ? { said: "paid", preimage }
      : { said: "unproven" };
  } catch {
    return { said: "unreadable" };
  }
}

function retryAfterOf(headers: Headers): number | null {
  const asked = headers.get("retry-after");
  if (asked === null) {
    return null;
  }
  const waitMs = /^\d+$/.test(asked) ? Number(asked) * 1000 : Date.parse(asked) - Date.now();

  return Number.isFinite(waitMs) ? Math.min(Math.max(waitMs, PACE_MS), LONGEST_LIMIT_MS) : null;
}

function shown(signal: AbortSignal | undefined): Promise<void> {
  if (!hidden()) {
    return Promise.resolve();
  }

  return new Promise((settle) => {
    const look = () => {
      if (!hidden() || signal?.aborted) {
        document.removeEventListener("visibilitychange", look);
        signal?.removeEventListener("abort", look);
        settle();
      }
    };
    document.addEventListener("visibilitychange", look);
    signal?.addEventListener("abort", look);
  });
}

function until(at: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((settle) => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      page()?.removeEventListener("visibilitychange", done);
      settle();
    };
    const timer = setTimeout(done, Math.max(at - Date.now(), 0));
    signal?.addEventListener("abort", done);
    page()?.addEventListener("visibilitychange", done);
  });
}

function hidden(): boolean {
  return page()?.hidden === true;
}

function page(): Document | undefined {
  return globalThis.document;
}
