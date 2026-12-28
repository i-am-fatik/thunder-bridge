import { Resolver } from "node:dns/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sats } from "../src/amount";
import type { ShopConfig } from "../src/shop";
import { aShop } from "./shop-harness";
import { type Issued, StubWallet } from "./stubs";

const TABLE_4 = "c0de4";
const PRICE_MSAT = 5_000_000;
const DAY_SECS = 24 * 3600;

beforeEach(() => {
  vi.useFakeTimers({ now: 1_800_000_000_000, toFake: ["Date"] });
  vi.spyOn(Resolver.prototype, "resolve4").mockResolvedValue(["93.184.216.34"]);
  vi.spyOn(Resolver.prototype, "resolve6").mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function pass(secs: number) {
  vi.setSystemTime(Date.now() + secs * 1000);
}

function aPrintingShop(config: Partial<ShopConfig> = {}) {
  return aShop({
    rangeForPrintedCode: (id) =>
      id.startsWith("c0de") ? { least: sats(5000), most: sats(5000) } : null,
    ...config,
  });
}

function said(invoice: Issued, more: object = {}) {
  const { bolt11, verifyUrl } = invoice;

  return { printedCodeId: TABLE_4, bolt11, verifyUrl, preimage: null, ...more };
}

function proof(invoice: Issued, more: object = {}) {
  return said(invoice, { preimage: invoice.preimage, ...more });
}

function paidByPhone(wallet: StubWallet): Issued {
  const invoice = wallet.issue(PRICE_MSAT);
  invoice.settled = true;

  return invoice;
}

describe("the phone tells the shop of an invoice and then proves it", () => {
  it("records the sale under its code when the payer never comes back", async () => {
    const kit = aPrintingShop();
    const invoice = kit.wallet.issue(PRICE_MSAT);
    await kit.shop.expectPrintedPayment(said(invoice));
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();

    expect(kit.store.sales().map((sale) => sale.printedCodeId)).toEqual([TABLE_4]);
  });

  it("asks the phone to come back later when the wallet answers with null", async () => {
    const kit = aPrintingShop();
    const invoice = kit.wallet.issue(PRICE_MSAT);
    kit.wallet.answer = () => Response.json(null);

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("try-again");
  });

  it("records it as well at a wallet whose invoices last a month", async () => {
    const kit = aPrintingShop();
    const invoice = kit.wallet.issue(PRICE_MSAT, undefined, 30 * DAY_SECS);
    await kit.shop.expectPrintedPayment(said(invoice));
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();

    expect(kit.store.sales().map((sale) => sale.printedCodeId)).toEqual([TABLE_4]);
  });

  it("stops asking about an unpaid one after a week", async () => {
    const kit = aPrintingShop();
    await kit.shop.expectPrintedPayment(said(kit.wallet.issue(PRICE_MSAT, undefined, 30 * DAY_SECS)));
    pass(8 * DAY_SECS);

    await kit.shop.reconcile();

    expect([...kit.store.invoices.values()].map((invoice) => invoice.state)).toEqual(["written-off"]);
  });

  it("records an honest proof while the shop is flooded with invoices nobody pays", async () => {
    const kit = aPrintingShop({ maxOpenPrinted: 2 });
    for (let one = 0; one < 5; one += 1) {
      await kit.shop.expectPrintedPayment(said(kit.wallet.issue(PRICE_MSAT)));
    }
    expect(kit.store.invoices.size).toBe(2);

    expect(await kit.shop.recordPrintedPayment(proof(paidByPhone(kit.wallet)))).toBe("recorded");

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("records one sale for a proof sent twice, under one code or two", async () => {
    const kit = aPrintingShop();
    const invoice = paidByPhone(kit.wallet);

    await kit.shop.recordPrintedPayment(proof(invoice));
    await kit.shop.recordPrintedPayment(proof(invoice));
    await kit.shop.recordPrintedPayment(proof(invoice, { printedCodeId: "c0de5" }));

    expect(kit.store.sales().map((sale) => sale.printedCodeId)).toEqual([TABLE_4]);
  });

  it("asks for the proof again while the wallet is down, and finds the sale by itself later", async () => {
    const kit = aPrintingShop();
    await kit.shop.expectPrintedPayment(said(kit.wallet.issue(PRICE_MSAT)));
    const invoice = paidByPhone(kit.wallet);
    kit.wallet.down = true;

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("try-again");
    expect(kit.store.sales()).toEqual([]);
    kit.wallet.down = false;
    pass(60);
    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });
});

describe("a wallet that answers with an error", () => {
  it("does not make the shop refuse a valid proof", async () => {
    const kit = aPrintingShop();
    const invoice = paidByPhone(kit.wallet);
    invoice.answers = () => Response.json({ status: "ERROR", reason: "try later" });

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("try-again");
    invoice.answers = null;
    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("recorded");
  });

  it("is asked again for the next proof instead of being remembered", async () => {
    const kit = aPrintingShop();
    const invoice = paidByPhone(kit.wallet);
    const answers = vi.spyOn(kit.wallet, "answer");
    answers.mockReturnValueOnce(Response.json({ status: "ERROR", reason: "try later" }));

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("try-again");
    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("recorded");
  });
});

describe("the shop checks a phone's proof at the seller's wallet", () => {
  it("records nothing for an invoice of the payer's own node", async () => {
    const kit = aPrintingShop();
    const real = paidByPhone(kit.wallet);
    const elsewhere = new StubWallet();
    elsewhere.issue(PRICE_MSAT);
    const own = paidByPhone(elsewhere);

    expect(await kit.shop.recordPrintedPayment(proof(own, { verifyUrl: real.verifyUrl }))).toBe("refused");

    expect(kit.store.sales()).toEqual([]);
  });

  it("contacts no host but the seller's wallet", async () => {
    const kit = aPrintingShop();
    const invoice = paidByPhone(kit.wallet);
    const verifyUrl = "https://payer.example.net/verify/1";

    await kit.shop.expectPrintedPayment(said(invoice, { verifyUrl }));
    expect(await kit.shop.recordPrintedPayment(proof(invoice, { verifyUrl }))).toBe("refused");

    expect(new Set(kit.wallet.contacted)).toEqual(new Set(["wallet.example.com"]));
    expect(kit.store.invoices.size).toBe(0);
  });

  it("records nothing for less than the label asks", async () => {
    const kit = aPrintingShop();
    const cheap = kit.wallet.issue(21_000);
    cheap.settled = true;

    expect(await kit.shop.recordPrintedPayment(proof(cheap))).toBe("refused");

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing without the preimage of that invoice", async () => {
    const kit = aPrintingShop();
    const invoice = paidByPhone(kit.wallet);

    for (const preimage of [null, "ff".repeat(32), "f"]) {
      expect(await kit.shop.recordPrintedPayment(proof(invoice, { preimage }))).toBe("refused");
    }

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing for an invoice that commits to somebody else's text", async () => {
    const kit = aPrintingShop();
    const invoice = kit.wallet.issue(PRICE_MSAT, "another account of the same wallet");
    invoice.settled = true;

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("refused");

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing under a code the shop never printed", async () => {
    const kit = aPrintingShop();

    expect(await kit.shop.recordPrintedPayment(proof(paidByPhone(kit.wallet), { printedCodeId: "table-4" }))).toBe(
      "refused",
    );

    expect(kit.wallet.contacted).toEqual([]);
  });
});

describe("only an invoice the shop asked for starts a delivery", () => {
  it("shows a sale as reported by a phone and delivers nothing", async () => {
    const kit = aPrintingShop();

    expect(await kit.shop.recordPrintedPayment(proof(paidByPhone(kit.wallet)))).toBe("recorded");
    await kit.shop.reconcile();

    expect(kit.store.sales()).toMatchObject([{ orderId: null, printedCodeId: TABLE_4 }]);
    expect(kit.delivered).toEqual([]);
  });

  it("does not let a phone claim the invoice of an order", async () => {
    const kit = aPrintingShop();
    const order = await kit.shop.createOrder(sats(5000), "A-1");
    await kit.shop.requestInvoice(order);
    const invoice = kit.wallet.issued[0] as Issued;
    invoice.settled = true;

    expect(await kit.shop.recordPrintedPayment(proof(invoice))).toBe("refused");

    expect(kit.store.sales()).toEqual([]);
    expect(kit.delivered).toEqual([]);
  });
});
