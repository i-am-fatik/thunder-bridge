import { Resolver } from "node:dns/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sats } from "../src/amount";
import type { PrintedPayment } from "../src/printed";
import { startPrintedPayment, printedLink, readPrintedLink } from "../src/printed";
import { randomShopId, nostrReceiptRequestFor } from "../src/receipt";
import type { RelayCursor, ShopConfig, ShopOrder } from "../src/shop";
import { aShop } from "./shop-harness";
import { aKey, aReceipt, type Issued, LIGHTNING_ADDRESS, StubRelays } from "./stubs";

const TABLE_4 = "c0de4";
const PRICE_MSAT = 5_000_000;
const RELAYS = ["wss://one.example.com", "wss://two.example.com", "wss://three.example.com"];
const [ONE, TWO, THREE] = RELAYS as [string, string, string];
const HOUR = 3600;

beforeEach(() => {
  vi.useFakeTimers({ now: 1_800_000_000_000, toFake: ["Date"] });
  vi.spyOn(Resolver.prototype, "resolve4").mockResolvedValue(["93.184.216.34"]);
  vi.spyOn(Resolver.prototype, "resolve6").mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const now = () => Date.now() / 1000;

function pass(secs: number) {
  vi.setSystemTime(Date.now() + secs * 1000);
}

function aReadingShop(config: Partial<ShopConfig> = {}) {
  const relays = new StubRelays();
  vi.stubGlobal("WebSocket", relays.socket());
  const nostrReceipts = { shopId: randomShopId(), relays: RELAYS };
  const kit = aShop({
    nostrReceipts,
    rangeForPrintedCode: (id) => (id === TABLE_4 ? { least: sats(5000), most: sats(5000) } : null),
    ...config,
  });
  const signer = aKey();
  kit.wallet.walletKey = signer.key;

  return { ...kit, relays, nostrReceipts, signer };
}

type Kit = ReturnType<typeof aReadingShop>;

function paidFromAPrint(kit: Kit, amountMsat = PRICE_MSAT, printedCodeId = TABLE_4) {
  const request = nostrReceiptRequestFor(kit.nostrReceipts, amountMsat, printedCodeId);
  const invoice = kit.wallet.issue(amountMsat, request);
  invoice.settled = true;

  return { request, invoice };
}

async function anOrder(kit: Kit) {
  const order = await kit.shop.createOrder(sats(5000), "A-1");
  await kit.shop.requestInvoice(order);

  return {
    order,
    invoice: kit.wallet.issued.at(-1) as Issued,
    request: kit.wallet.nostrReceiptRequests.at(-1) as string,
  };
}

const paidWith = async (kit: Kit, order: string) =>
  ((await kit.store.order(order)) as ShopOrder).paidWithHash;

describe("the wallet's own receipt is the first way to learn of a closed page", () => {
  it("records a sale the phone never told of", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toMatchObject([{ printedCodeId: TABLE_4, orderId: null }]);
    expect(kit.delivered).toEqual([]);
  });

  it("finds a payment only one of three relays has", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    kit.relays.down.add(ONE);
    kit.relays.publish(THREE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
    expect([...kit.store.relays.keys()].sort()).toEqual([THREE, TWO].sort());
  });

  it("notes where it read every relay on Bun, which closes a socket inside close()", async () => {
    const kit = aReadingShop();
    kit.relays.closesAtOnce = true;
    const { request, invoice } = paidFromAPrint(kit);
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
    expect([...kit.store.relays.keys()].sort()).toEqual([...RELAYS].sort());
  });

  it("finds a receipt that reached the relay seven minutes after its date", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    const receipt = aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request, { at: now() });
    for (let run = 1; run <= 6; run += 1) {
      pass(60);
      await kit.shop.reconcile();
    }
    expect(kit.store.sales()).toEqual([]);
    kit.relays.publish(TWO, receipt);
    pass(60);

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("records what was paid while no run happened for a day", async () => {
    const kit = aReadingShop();
    await kit.shop.reconcile();
    pass(HOUR);
    const { request, invoice } = paidFromAPrint(kit);
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));
    pass(23 * HOUR);

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("reads on past a relay that hands out a page at a time", async () => {
    const kit = aReadingShop();
    kit.relays.atMost = 100;
    const { request, invoice } = paidFromAPrint(kit);
    kit.relays.publish(
      ONE,
      aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request, { at: now() - HOUR }),
    );
    const other = paidFromAPrint(kit, PRICE_MSAT, "never printed");
    for (let one = 0; one < 100; one += 1) {
      kit.relays.publish(
        ONE,
        aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, other.invoice, other.request, {
          at: now() - one,
        }),
      );
    }

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("finds a receipt that a lying relay serves under the same id with another body", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    const real = aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request);
    kit.relays.publish(ONE, { ...real, tags: [["p", kit.nostrReceipts.shopId]] });
    kit.relays.publish(TWO, real);

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("reads a relay to its end even when its pages are short", async () => {
    const kit = aReadingShop();
    kit.relays.atMost = 5;
    for (let one = 0; one < 12; one += 1) {
      const { request, invoice } = paidFromAPrint(kit);
      const at = now() - one;
      kit.relays.publish(
        ONE,
        aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request, { at }),
      );
    }

    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(12);
  });

  it("still asks the wallet when a receipt cannot be handled, and reads that relay again", async () => {
    let ratesAreDown = true;
    const kit = aReadingShop({
      rangeForPrintedCode: () => {
        if (ratesAreDown) throw new Error("no exchange answers");
        return { least: sats(5000), most: sats(5000) };
      },
    });
    const sale = paidFromAPrint(kit);
    kit.relays.publish(
      ONE,
      aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, sale.invoice, sale.request),
    );
    const { order, invoice } = await anOrder(kit);
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();
    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
    expect(kit.store.relays.get(ONE)?.untilSecs).toBeNull();
    ratesAreDown = false;
    pass(60);
    await kit.shop.reconcile();

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("records the other receipts of a relay when one code cannot be priced", async () => {
    const kit = aReadingShop({
      rangeForPrintedCode: (id) => {
        if (id === "c0de5") throw new Error("no exchange answers");
        return { least: sats(5000), most: sats(5000) };
      },
    });
    for (const printedCodeId of ["c0de5", TABLE_4]) {
      const { request, invoice } = paidFromAPrint(kit, PRICE_MSAT, printedCodeId);
      kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));
    }

    await kit.shop.reconcile();

    expect(kit.store.sales().map((sale) => sale.printedCodeId)).toEqual([TABLE_4]);
    const { sinceSecs, nextSinceSecs } = kit.store.relays.get(ONE) as RelayCursor;
    expect(nextSinceSecs).toBe(sinceSecs);
  });

  it("finds a sale under a flood of real receipts, a bounded number of them a run", async () => {
    const kit = aReadingShop();
    const sale = paidFromAPrint(kit);
    const sold = aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, sale.invoice, sale.request, {
      at: now() - 1000,
    });
    const { request, invoice } = paidFromAPrint(kit, 21_000, "never printed");
    const flood = aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request);
    for (const relay of RELAYS) {
      kit.relays.publish(relay, sold);
      for (let one = 0; one < 600; one += 1) {
        const id = one.toString(16).padStart(64, "0");
        kit.relays.publish(relay, { ...flood, id, created_at: now() - one });
      }
    }
    const { order, invoice: paid } = await anOrder(kit);
    paid.settled = true;
    pass(60);

    await kit.shop.reconcile();
    expect(await paidWith(kit, order)).toBe(paid.paymentHash);
    expect(kit.relays.asked.every(({ filter }) => filter.limit === 120)).toBe(true);
    for (let run = 0; run < 13; run += 1) {
      pass(60);
      await kit.shop.reconcile();
    }

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("goes on past a second that holds more receipts than one run reads", async () => {
    const kit = aReadingShop();
    const sale = paidFromAPrint(kit);
    const at = now() - 100;
    kit.relays.publish(
      ONE,
      aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, sale.invoice, sale.request, { at: at - 1 }),
    );
    const { request, invoice } = paidFromAPrint(kit, 21_000, "never printed");
    const flood = aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request, { at });
    for (let one = 0; one < 150; one += 1) {
      kit.relays.publish(ONE, { ...flood, id: one.toString(16).padStart(64, "0") });
    }

    for (let run = 0; run < 3; run += 1) {
      await kit.shop.reconcile();
      pass(60);
    }

    expect(kit.store.sales()).toHaveLength(1);
  });

  it("reaches new sales while an older one still cannot be priced", async () => {
    const kit = aReadingShop({
      rangeForPrintedCode: (id) => {
        if (id === "c0de5") throw new Error("no exchange answers");
        return { least: sats(5000), most: sats(5000) };
      },
    });
    const publish = (printedCodeId: string) => {
      const { request, invoice } = paidFromAPrint(kit, PRICE_MSAT, printedCodeId);
      kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));
    };
    for (let one = 0; one < 130; one += 1) {
      publish("c0de5");
    }
    await kit.shop.reconcile();
    pass(60);
    publish(TABLE_4);

    for (let run = 0; run < 3; run += 1) {
      await kit.shop.reconcile();
      pass(60);
    }

    expect(kit.store.sales().map((sale) => sale.printedCodeId)).toEqual([TABLE_4]);
  });

  it("takes the preimage of an order from a receipt whoever signed it", async () => {
    const kit = aReadingShop();
    const { order, invoice, request } = await anOrder(kit);
    const receipt = aReceipt(aKey().secret, kit.nostrReceipts.shopId, invoice, request);
    kit.relays.publish(ONE, { ...receipt, pubkey: kit.signer.key });
    kit.wallet.questions.length = 0;

    await kit.shop.reconcile();

    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
    expect(kit.wallet.questions).toEqual([]);
  });

  it("stops believing a relay at its first forged receipt, before it costs the store anything", async () => {
    const kit = aReadingShop();
    const forger = aKey();
    const forged = Array.from({ length: 30 }, () => {
      const { request, invoice } = paidFromAPrint(kit);
      const receipt = aReceipt(forger.secret, kit.nostrReceipts.shopId, invoice, request);
      return { ...receipt, pubkey: kit.signer.key };
    });
    for (const event of forged) {
      kit.relays.publish(ONE, event);
    }
    const { order, invoice } = await anOrder(kit);
    invoice.settled = true;
    const lookedUp = vi.spyOn(kit.store, "invoice");
    pass(60);

    await kit.shop.reconcile();

    expect(lookedUp).not.toHaveBeenCalled();
    expect(kit.store.relays.has(ONE)).toBe(false);
    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
  });

  it("asks the wallet in the same run when no relay has a receipt", async () => {
    const kit = aReadingShop();
    const { order, invoice } = await anOrder(kit);
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();

    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
  });

  it("asks the wallet nothing about an order whose receipt it found", async () => {
    const kit = aReadingShop();
    const { order, invoice, request } = await anOrder(kit);
    kit.relays.publish(TWO, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));
    kit.wallet.questions.length = 0;
    pass(60);

    await kit.shop.reconcile();

    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
    expect(kit.delivered).toEqual([order]);
    expect(kit.wallet.questions).toEqual([]);
  });

  it("asks as before at a wallet that publishes no receipts", async () => {
    const kit = aReadingShop();
    kit.wallet.walletKey = null;
    const { order } = await anOrder(kit);
    await kit.shop.reconcile();

    expect((await kit.shop.requestInvoice(order)).state).toBe("payable");
    expect(kit.wallet.nostrReceiptRequests).toEqual([null]);
    expect(kit.relays.asked).toEqual([]);
  });
});

describe("a receipt is checked before it counts", () => {
  it("records nothing for a receipt somebody else signed", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    const forged = aReceipt(aKey().secret, kit.nostrReceipts.shopId, invoice, request);
    vi.spyOn(kit.relays, "answer").mockReturnValue([
      forged,
      { ...forged, pubkey: kit.signer.key },
    ]);

    await kit.shop.reconcile();

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing when the invoice does not commit to the request", async () => {
    const kit = aReadingShop();
    const { request } = paidFromAPrint(kit);
    const invoice = kit.wallet.issue(PRICE_MSAT, "something else");
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing for an amount its code does not take", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit, 21_000);
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toEqual([]);
  });

  it("records nothing when the request inside names another shop", async () => {
    const kit = aReadingShop();
    const request = nostrReceiptRequestFor({ ...kit.nostrReceipts, shopId: aKey().key }, PRICE_MSAT, TABLE_4);
    const invoice = kit.wallet.issue(PRICE_MSAT, request);
    kit.relays.publish(ONE, aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request));

    await kit.shop.reconcile();

    expect(kit.store.sales()).toEqual([]);
  });

  it("marks an order paid only on the preimage the wallet gives when the receipt has none", async () => {
    const kit = aReadingShop();
    const { order, invoice, request } = await anOrder(kit);
    for (const preimage of [null, "ff".repeat(32)]) {
      kit.relays.publish(
        ONE,
        aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, invoice, request, { preimage }),
      );
    }
    pass(60);
    await kit.shop.reconcile();
    expect(await paidWith(kit, order)).toBeNull();
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();

    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
  });

  it("records one payment once however many ways it arrives", async () => {
    const kit = aReadingShop();
    const sale = paidFromAPrint(kit);
    const { order, invoice, request } = await anOrder(kit);
    invoice.settled = true;
    for (const relay of RELAYS) {
      for (const paid of [sale, { invoice, request }]) {
        kit.relays.publish(
          relay,
          aReceipt(kit.signer.secret, kit.nostrReceipts.shopId, paid.invoice, paid.request),
        );
      }
    }
    const { bolt11, verifyUrl, preimage } = sale.invoice;
    const proof = { printedCodeId: TABLE_4, bolt11, verifyUrl, nostrReceiptRequest: sale.request, preimage };

    const [, answer] = await Promise.all([kit.shop.reconcile(), kit.shop.recordPrintedPayment(proof)]);
    await Promise.all([kit.shop.confirmPayment(order, invoice.preimage), kit.shop.reconcile()]);

    expect(answer).toBe("recorded");
    expect(kit.store.sales()).toHaveLength(1);
    expect(kit.delivered).toEqual([order]);
    expect(kit.problems).toEqual([]);
  });

  it("stores a sale from the phone with its printed code and its request", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit);
    const { bolt11, verifyUrl, preimage } = invoice;
    const sent = JSON.stringify({
      printedCodeId: TABLE_4,
      bolt11,
      verifyUrl,
      nostrReceiptRequest: request,
      preimage,
    });

    expect(await kit.shop.recordPrintedPayment(JSON.parse(sent))).toBe("recorded");

    expect(kit.store.sales()).toMatchObject([
      { printedCodeId: TABLE_4, nostrReceiptRequest: request },
    ]);
  });

  it("refuses a proof whose request names another code", async () => {
    const kit = aReadingShop();
    const { request, invoice } = paidFromAPrint(kit, PRICE_MSAT, "c0de5");
    const { bolt11, verifyUrl, preimage } = invoice;

    expect(
      await kit.shop.recordPrintedPayment({ printedCodeId: TABLE_4, bolt11, verifyUrl, nostrReceiptRequest: request, preimage }),
    ).toBe("refused");
  });
});

describe("a receipt names nothing readable", () => {
  it("asks for an order's invoice with a random id and a key made for that payment", async () => {
    const kit = aReadingShop();
    const first = await anOrder(kit);
    const second = await anOrder(kit);
    const [one, other] = [first, second].map(({ request }) => JSON.parse(request));

    expect(one.content).toMatch(/^[0-9a-f]{24}$/);
    expect(one.content).not.toBe(other.content);
    expect(one.pubkey).not.toBe(other.pubkey);
    for (const { order, request } of [first, second]) {
      expect(request).not.toContain(order);
      expect(request).not.toContain("A-1");
    }
  });

  it("refuses an invoice that does not commit to the request it was asked with", async () => {
    const kit = aReadingShop();
    kit.wallet.committing = () => "the metadata instead";
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const order = await kit.shop.createOrder(sats(5000), "A-1");

    expect(await kit.shop.requestInvoice(order)).toEqual({ state: "try-again" });
  });

  it("asks from the phone with the printed code alone, and the shop takes that proof", async () => {
    const kit = aReadingShop();
    const link = printedLink("https://shop.example.com/pay", {
      lightningAddress: LIGHTNING_ADDRESS,
      leastMsat: PRICE_MSAT,
      mostMsat: PRICE_MSAT,
      id: TABLE_4,
      nostrReceipts: kit.nostrReceipts,
    });
    const printed = readPrintedLink(link);
    expect(printed?.nostrReceipts).toEqual(kit.nostrReceipts);
    vi.stubGlobal("fetch", async (url: string) => kit.wallet.answer(url));
    const told: PrintedPayment[] = [];
    await startPrintedPayment(printed as NonNullable<typeof printed>, PRICE_MSAT, {
      show: () => {
        (kit.wallet.issued[0] as Issued).settled = true;
      },
      tellShop: async (payment) => {
        told.push(payment);
        return "recorded";
      },
    });

    const { content, tags } = JSON.parse(kit.wallet.nostrReceiptRequests[0] as string);
    expect(content).toBe(TABLE_4);
    expect(tags.map(([tag]: string[]) => tag)).toEqual(["p", "amount", "relays"]);
    expect(await kit.shop.recordPrintedPayment(told.at(-1))).toBe("recorded");
  });

  it("asks for no receipt and reads none when the shop turned them off", async () => {
    const kit = aReadingShop({ nostrReceipts: undefined });
    const { order, invoice } = await anOrder(kit);
    invoice.settled = true;
    pass(60);

    await kit.shop.reconcile();

    expect(kit.wallet.nostrReceiptRequests).toEqual([null]);
    expect(kit.relays.asked).toEqual([]);
    expect(await paidWith(kit, order)).toBe(invoice.paymentHash);
  });

  it("refuses to start on fewer than three relays or a plain ws one", () => {
    for (const relays of [
      [ONE, TWO],
      [ONE, ONE, ONE],
      [ONE, TWO, "ws://three.example.com"],
    ]) {
      expect(() => aReadingShop({ nostrReceipts: { shopId: randomShopId(), relays } })).toThrow("relays");
    }
  });
});
