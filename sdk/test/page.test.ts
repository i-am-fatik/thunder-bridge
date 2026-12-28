import { sha256 } from "@noble/hashes/sha2.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bytesToHex, hexToBytes } from "../../core/bytes.js";
import { type WatchOptions, type Watched, watchInvoice } from "../src/page";
import { bolt11 } from "./encode";

const NOW = 1_800_000_000_000;
const PREIMAGE = "11".repeat(32);
const VERIFY = "https://wallet.example.com/verify/1";
const EXPIRES_IN_SECS = 600;

type Wallet = (secs: number, asked: number) => Response | Promise<Response>;

const unpaid = () => Response.json({ settled: false, preimage: null });
const paid = (preimage: string | null = PREIMAGE) => Response.json({ settled: true, preimage });
const blocked = () => {
  throw new TypeError("Failed to fetch");
};

let askedAt: number[] = [];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  askedAt = [];
});

function secs(): number {
  return (Date.now() - NOW) / 1000;
}

function watching(wallet: Wallet, options: WatchOptions = {}): { ended: () => Watched | null } {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      expect(url).toBe(VERIFY);
      askedAt.push(secs());
      return wallet(secs(), askedAt.length);
    }),
  );
  const invoice = bolt11({
    paymentHash: bytesToHex(sha256(hexToBytes(PREIMAGE))),
    amountMsat: 21_000,
    issuedAtSecs: NOW / 1000,
    expirySecs: EXPIRES_IN_SECS,
  });
  let ended: Watched | null = null;
  void watchInvoice({ bolt11: invoice, verifyUrl: VERIFY }, options).then((how) => {
    ended = how;
  });

  return { ended: () => ended };
}

const pass = (forSecs: number) => vi.advanceTimersByTimeAsync(forSecs * 1000);

function aPage(): Document & { turn: (hidden: boolean) => void } {
  const target = new EventTarget();
  const page = Object.assign(target, {
    hidden: false,
    turn(hidden: boolean) {
      page.hidden = hidden;
      target.dispatchEvent(new Event("visibilitychange"));
    },
  });
  vi.stubGlobal("document", page);

  return page as unknown as Document & { turn: (hidden: boolean) => void };
}

describe("the payer's page asks the wallet and proves the answer", () => {
  it("has the preimage within one pace of the wallet settling", async () => {
    const watch = watching((at) => (at >= 40 ? paid() : unpaid()));

    await pass(39.9);
    expect(watch.ended()).toBeNull();
    await pass(3.1);

    expect(watch.ended()).toEqual({ state: "paid", preimage: PREIMAGE });
    expect(askedAt.slice(0, 4)).toEqual([0, 3, 6, 9]);
  });

  it("does not report a preimage that hashes to another payment", async () => {
    const watch = watching(() => paid("22".repeat(32)));

    await pass(30);

    expect(watch.ended()).toBeNull();
  });

  it("does not report settled without a preimage", async () => {
    const watch = watching(() => paid(null));

    await pass(30);

    expect(watch.ended()).toBeNull();
  });

  it("survives a wallet that is unreachable for two answers", async () => {
    const watch = watching((_at, asked) => (asked < 3 ? blocked() : paid()));

    await pass(6);

    expect(watch.ended()).toEqual({ state: "paid", preimage: PREIMAGE });
  });

  it("waits out a limit it can read", async () => {
    watching((_at, asked) =>
      asked === 1 ? new Response("", { status: 429, headers: { "retry-after": "10" } }) : unpaid(),
    );

    await pass(9.9);
    expect(askedAt).toEqual([0]);
    await pass(0.2);

    expect(askedAt).toEqual([0, 10]);
  });

  it("doubles its wait on a limit it cannot read, up to thirty seconds", async () => {
    watching(() => new Response("", { status: 429 }));

    await pass(110);

    expect(askedAt).toEqual([0, 6, 18, 42, 72, 102]);
  });

  it("does not spin on a limit longer than a timer can hold", async () => {
    watching(() => new Response("", { status: 429, headers: { "retry-after": "9999999999" } }));

    await pass(300);

    expect(askedAt).toEqual([0]);
  });

  it("asks once more after the expiry and reports the invoice expired", async () => {
    const watch = watching(unpaid);

    await pass(EXPIRES_IN_SECS - 0.1);
    expect(watch.ended()).toBeNull();
    await pass(60);

    expect(watch.ended()).toEqual({ state: "expired" });
    expect(askedAt.filter((at) => at >= EXPIRES_IN_SECS)).toHaveLength(1);
  });

  it("does not call an invoice expired while the wallet gives no clear answer", async () => {
    const down = () => new Response("", { status: 500 });
    const watch = watching((at) =>
      at < EXPIRES_IN_SECS ? unpaid() : at < 640 ? down() : at < 660 ? paid(null) : paid(),
    );

    await pass(655);
    expect(watch.ended()).toBeNull();
    await pass(10);

    expect(watch.ended()).toEqual({ state: "paid", preimage: PREIMAGE });
  });

  it("stops asking when the page stops the watch", async () => {
    const stop = new AbortController();
    const watch = watching(unpaid, { signal: stop.signal });

    await pass(4);
    stop.abort();
    await pass(30);

    expect(watch.ended()).toEqual({ state: "stopped" });
    expect(askedAt).toEqual([0, 3]);
  });
});

describe("coming back to the page asks at once", () => {
  it("asks nothing while hidden, and shows the payment after one answer on the return", async () => {
    const page = aPage();
    const watch = watching((at) => (at >= 10 ? paid() : unpaid()));

    await pass(4);
    page.turn(true);
    await pass(20);
    expect(askedAt).toEqual([0, 3]);
    page.turn(false);
    await pass(0);

    expect(askedAt).toEqual([0, 3, 24]);
    expect(watch.ended()).toEqual({ state: "paid", preimage: PREIMAGE });
  });
});

describe("a wallet a page cannot read is asked through the shop", () => {
  it("asks the shop after three blocked answers, and the wallet only now and then", async () => {
    const shopAsked: number[] = [];
    const askShop = async () => {
      shopAsked.push(secs());
      return secs() >= 50;
    };
    const watch = watching(blocked, { askShop });

    await pass(60);

    expect(shopAsked.slice(0, 3)).toEqual([6, 9, 12]);
    expect(askedAt).toEqual([0, 3, 6, 36]);
    expect(watch.ended()).toEqual({ state: "paid", preimage: null });
  });

  it("does not take the shop's silence for an answer after the expiry", async () => {
    let shopIsUp = false;
    const askShop = async () => {
      if (!shopIsUp) throw new TypeError("Failed to fetch");
      return false;
    };
    const watch = watching(blocked, { askShop });

    await pass(EXPIRES_IN_SECS + 30);
    expect(watch.ended()).toBeNull();
    shopIsUp = true;
    await pass(3);

    expect(watch.ended()).toEqual({ state: "expired" });
  });

  it("goes back to the wallet once it can be read again", async () => {
    const askShop = vi.fn(async () => false);
    const watch = watching((at) => (at < 30 ? blocked() : at < 40 ? unpaid() : paid()), {
      askShop,
    });

    await pass(37);
    const throughTheShop = askShop.mock.calls.length;
    await pass(10);

    expect(watch.ended()).toEqual({ state: "paid", preimage: PREIMAGE });
    expect(askShop.mock.calls.length).toBe(throughTheShop);
  });
});
