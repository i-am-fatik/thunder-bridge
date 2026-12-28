import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ShownInvoice, Watched } from "../src/page";
import {
  type PrintedPayment,
  startPrintedPayment,
  printedLink,
  readPrintedLink,
  resumePrintedPayment,
} from "../src/printed";
import { type Issued, LIGHTNING_ADDRESS, StubWallet } from "./stubs";

const TABLE = { lightningAddress: LIGHTNING_ADDRESS, leastMsat: 1_000_000, mostMsat: 10_000_000, id: "c0de", nostrReceipts: null };
const FIVE_THOUSAND_SATS = 5_000_000;

beforeEach(() => {
  vi.useFakeTimers({ now: 1_800_000_000_000 });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const pass = (secs: number) => vi.advanceTimersByTimeAsync(secs * 1000);

function aPhone(wallet: StubWallet, answers: () => Promise<"recorded" | "refused" | "try-again">) {
  vi.stubGlobal("fetch", async (url: string) => wallet.answer(url));
  const kept = new Map<string, string>();
  const happened: string[] = [];
  const told: PrintedPayment[] = [];
  const shown: ShownInvoice[] = [];
  const options = {
    show: (invoice: ShownInvoice) => {
      happened.push("shown");
      shown.push(invoice);
    },
    tellShop: (payment: PrintedPayment) => {
      happened.push(payment.preimage === null ? "told unpaid" : "proved");
      told.push(payment);
      return answers();
    },
    storage: {
      getItem: (slot: string) => kept.get(slot) ?? null,
      setItem: (slot: string, value: string) => void kept.set(slot, value),
      removeItem: (slot: string) => void kept.delete(slot),
    },
  };

  return { options, kept, happened, told, shown };
}

const recorded = async () => "recorded" as const;
const shopIsDown = async () => {
  throw new TypeError("Failed to fetch");
};

async function leftForTwoDays() {
  const wallet = new StubWallet();
  const phone = aPhone(wallet, recorded);
  const closed = new AbortController();
  void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, { ...phone.options, signal: closed.signal });
  await pass(1);
  closed.abort();
  await pass(2 * 24 * 3600);

  return { phone, invoice: wallet.issued[0] as Issued };
}

describe("a printed QR is paid from the payer's phone alone", () => {
  it("shows an invoice and then the payment while the shop is switched off", async () => {
    const wallet = new StubWallet();
    const phone = aPhone(wallet, shopIsDown);
    let ended: Watched | null = null;
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options).then((how) => {
      ended = how;
    });
    await pass(1);
    const invoice = wallet.issued[0] as Issued;
    expect(phone.shown).toEqual([{ bolt11: invoice.bolt11, verifyUrl: invoice.verifyUrl }]);

    invoice.settled = true;
    await pass(3);

    expect(ended).toEqual({ state: "paid", preimage: invoice.preimage });
  });

  it("asks for an invoice of its own for each of two payers", async () => {
    const wallet = new StubWallet();
    const one = aPhone(wallet, recorded);
    const other = aPhone(wallet, recorded);

    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, one.options);
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, other.options);
    await pass(1);

    expect(wallet.issued).toHaveLength(2);
    expect(one.shown[0]?.bolt11).not.toBe(other.shown[0]?.bolt11);
  });

  it("shows no invoice for another amount than it asked for", async () => {
    const wallet = new StubWallet();
    wallet.repeats = wallet.issue(6_000_000);
    const phone = aPhone(wallet, recorded);

    await expect(startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options)).rejects.toMatchObject({
      reason: "invoice-refused",
    });

    expect(phone.happened).toEqual([]);
  });

  it("shows no invoice that does not commit to the printed address", async () => {
    const wallet = new StubWallet();
    wallet.repeats = wallet.issue(FIVE_THOUSAND_SATS, "somebody else");
    const phone = aPhone(wallet, recorded);

    await expect(startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options)).rejects.toMatchObject({
      reason: "invoice-refused",
    });
    expect(phone.shown).toEqual([]);
  });

  it("says the wallet is unreachable when it answers with null", async () => {
    const wallet = new StubWallet();
    wallet.answer = () => Response.json(null);
    const phone = aPhone(wallet, recorded);

    await expect(startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options)).rejects.toMatchObject({
      reason: "unreachable",
    });
    expect(phone.shown).toEqual([]);
  });

  it("picks an unfinished payment up when the link is opened again", async () => {
    const wallet = new StubWallet();
    const phone = aPhone(wallet, recorded);
    const closed = new AbortController();
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, { ...phone.options, signal: closed.signal });
    await pass(1);
    closed.abort();
    const invoice = wallet.issued[0] as Issued;
    invoice.settled = true;
    await pass(120);

    const watched = await resumePrintedPayment(TABLE, phone.options);
    await pass(0);

    expect(watched).toEqual({ state: "paid", preimage: invoice.preimage });
    expect(phone.told.at(-1)?.preimage).toBe(invoice.preimage);
    expect(await resumePrintedPayment(TABLE, phone.options)).toBeNull();
  });

  it("still finds the payment when the link is opened after the expiry and the wallet is down", async () => {
    const wallet = new StubWallet();
    const phone = aPhone(wallet, recorded);
    const closed = new AbortController();
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, { ...phone.options, signal: closed.signal });
    await pass(1);
    closed.abort();
    const invoice = wallet.issued[0] as Issued;
    invoice.settled = true;
    await pass(3600);
    wallet.down = true;
    let ended: Watched | null = null;
    void resumePrintedPayment(TABLE, phone.options).then((how) => {
      ended = how;
    });
    await pass(5);
    expect(ended).toBeNull();
    wallet.down = false;
    await pass(5);

    expect(ended).toEqual({ state: "paid", preimage: invoice.preimage });
  });

  it("lets the code be paid again a day after an expiry the wallet says nothing clear about", async () => {
    const { phone, invoice } = await leftForTwoDays();
    invoice.answers = () => Response.json({ status: "ERROR" });

    expect(await resumePrintedPayment(TABLE, phone.options)).toBeNull();
    invoice.answers = null;
    invoice.settled = true;

    expect(await resumePrintedPayment(TABLE, phone.options)).toEqual({
      state: "paid",
      preimage: invoice.preimage,
    });
  });

  it("asks the wallet before it lets go of an old invoice, and hands over what was paid", async () => {
    const { phone, invoice } = await leftForTwoDays();
    invoice.settled = true;

    expect(await resumePrintedPayment(TABLE, phone.options)).toEqual({
      state: "paid",
      preimage: invoice.preimage,
    });
    await pass(1);
    expect(phone.kept.size).toBe(0);
  });

  it("forgets an old invoice the wallet says is unpaid", async () => {
    const { phone } = await leftForTwoDays();

    expect(await resumePrintedPayment(TABLE, phone.options)).toBeNull();
    expect(phone.kept.size).toBe(0);
  });

  it("refuses an amount the code does not take, and asks nobody", async () => {
    const wallet = new StubWallet();
    const phone = aPhone(wallet, recorded);

    await expect(startPrintedPayment(TABLE, 21_000, phone.options)).rejects.toMatchObject({
      reason: "amount-not-accepted",
    });
    expect(wallet.contacted).toEqual([]);
  });
});

describe("the printed link", () => {
  it("says everything after the hash, where no server is sent it", () => {
    const link = printedLink("https://shop.example.com/pay", TABLE);

    expect(link.split("#")[0]).toBe("https://shop.example.com/pay");
    expect(readPrintedLink(link)).toEqual(TABLE);
  });

  it("carries every field under its own name, and is read back by it", () => {
    const relays = ["wss://one.example.com", "wss://two.example.com", "wss://three.example.com"];
    const printed = {
      ...TABLE,
      nostrReceipts: { shopId: "ab".repeat(32), relays },
    };
    const said = new URLSearchParams([
      ["lightningAddress", LIGHTNING_ADDRESS],
      ["leastMsat", "1000000"],
      ["mostMsat", "10000000"],
      ["id", "c0de"],
      ["shopId", "ab".repeat(32)],
      ...relays.map((relay) => ["relay", relay]),
    ]);
    const link = `https://shop.example.com/pay#${said}`;

    expect(printedLink("https://shop.example.com/pay", printed)).toBe(link);
    expect(readPrintedLink(link)).toEqual(printed);
  });

  it("is not read from a link that says too little or a range nobody can pay", () => {
    expect(readPrintedLink("https://shop.example.com/pay")).toBeNull();
    const link = printedLink("https://shop.example.com/pay", TABLE);
    for (const least of ["0", "NaN", "10000001"]) {
      expect(readPrintedLink(link.replace("leastMsat=1000000", `leastMsat=${least}`))).toBeNull();
    }
  });

  it.each([
    ["address-unusable", { lightningAddress: "not an address" }],
    ["cannot-prove-delivery", { lightningAddress: "somebody@zeuspay.com" }],
    ["amount-not-accepted", { leastMsat: Number.NaN, mostMsat: Number.NaN }],
    ["amount-not-accepted", { leastMsat: 0 }],
    ["amount-not-accepted", { leastMsat: 9, mostMsat: 5 }],
  ])("is refused as %s before anybody prints %o", (reason, wrong) => {
    expect(() => printedLink("https://shop.example.com/pay", { ...TABLE, ...wrong })).toThrow(
      expect.objectContaining({ reason }),
    );
  });
});

it("throws an error that says its own name", () => {
  const unusable = { ...TABLE, lightningAddress: "not an address" };

  expect(() => printedLink("https://shop.example.com/pay", unusable)).toThrow(
    expect.objectContaining({ name: "SellerWalletError", reason: "address-unusable" }),
  );
});

describe("the phone tells the shop of an invoice and then proves it", () => {
  it("tells the shop before it shows, waits for no answer, and proves the same invoice", async () => {
    const wallet = new StubWallet();
    const phone = aPhone(wallet, () => new Promise(() => {}));
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options);
    await pass(1);
    expect(phone.happened).toEqual(["told unpaid", "shown"]);
    const invoice = wallet.issued[0] as Issued;
    invoice.settled = true;
    await pass(3);

    const { bolt11, verifyUrl, preimage } = invoice;
    expect(phone.told).toEqual([
      { printedCodeId: "c0de", bolt11, verifyUrl, nostrReceiptRequest: null, preimage: null },
      { printedCodeId: "c0de", bolt11, verifyUrl, nostrReceiptRequest: null, preimage },
    ]);
  });

  it("sends the proof until the shop takes it, and forgets it only then", async () => {
    const wallet = new StubWallet();
    let up = false;
    const phone = aPhone(wallet, async () => (up ? "recorded" : "try-again"));
    void startPrintedPayment(TABLE, FIVE_THOUSAND_SATS, phone.options);
    await pass(1);
    (wallet.issued[0] as Issued).settled = true;
    await pass(6);
    expect(phone.kept.size).toBe(1);
    up = true;
    await pass(3);

    expect(phone.kept.size).toBe(0);
    const sent = phone.told.length;
    await pass(60);
    expect(phone.told).toHaveLength(sent);
  });
});
