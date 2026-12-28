import { Resolver } from "node:dns/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sats } from "../src/amount";
import type { ShopOrder } from "../src/shop";
import { aShop } from "./shop-harness";
import { EXPIRES_IN_SECS, type Issued } from "./stubs";

const NOW = 1_800_000_000_000;
const MINUTE = 60;
const HOUR = 60 * MINUTE;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.spyOn(console, "warn").mockImplementation(() => {});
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

async function shown(kit: ReturnType<typeof aShop>, amount = 21) {
  const order = await kit.shop.createOrder(sats(amount), "A-1");
  await kit.shop.requestInvoice(order);

  return { order, invoice: kit.wallet.issued.at(-1) as Issued };
}

async function isPaid(kit: ReturnType<typeof aShop>, order: string) {
  return ((await kit.store.order(order)) as ShopOrder).paidWithHash !== null;
}

describe("the shop confirms from a preimage and nothing else", () => {
  it("marks the order paid on the preimage of its own invoice", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);

    expect(await kit.shop.confirmPayment(order, invoice.preimage)).toBe(true);

    expect(await isPaid(kit, order)).toBe(true);
    expect(kit.delivered).toEqual([order]);
  });

  it("leaves an order unpaid when a request only claims it was paid", async () => {
    const kit = aShop();
    const { order } = await shown(kit);

    for (const claimed of [undefined, null, true, "", "paid", "ff".repeat(32), "f"]) {
      expect(await kit.shop.confirmPayment(order, claimed)).toBe(false);
    }

    expect(await isPaid(kit, order)).toBe(false);
  });

  it("leaves an expensive order unpaid on the preimage of a cheap one", async () => {
    const kit = aShop();
    const cheap = await shown(kit, 21);
    const expensive = await shown(kit, 21_000);

    expect(await kit.shop.confirmPayment(expensive.order, cheap.invoice.preimage)).toBe(false);

    expect(await isPaid(kit, expensive.order)).toBe(false);
  });

  it("refuses a second order an invoice whose payment hash another holds", async () => {
    const kit = aShop();
    const first = await shown(kit);
    kit.wallet.repeats = first.invoice;
    const second = await kit.shop.createOrder(sats(21), "A-2");

    expect(await kit.shop.requestInvoice(second)).toEqual({ state: "try-again" });

    expect(await kit.store.invoicesOf(second)).toEqual([]);
  });
});

describe("the shop asks for a page only what it stored", () => {
  it("names an order by an id nobody can guess", async () => {
    const kit = aShop();
    const ids = await Promise.all(
      Array.from({ length: 50 }, () => kit.shop.createOrder(sats(1), "same")),
    );

    expect(new Set(ids).size).toBe(50);
    expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-/);
  });

  it("asks the wallet once however often a page asks in one second", async () => {
    const kit = aShop();
    const { order } = await shown(kit);
    kit.wallet.questions.length = 0;
    pass(3);

    await Promise.all(Array.from({ length: 100 }, () => kit.shop.askWhetherPaid(order)));
    expect(kit.wallet.questions).toHaveLength(1);
    pass(3);
    await kit.shop.askWhetherPaid(order);

    expect(kit.wallet.questions).toHaveLength(2);
  });

  it("confirms the order itself when the wallet releases the preimage", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    invoice.settled = true;
    pass(3);

    expect(await kit.shop.askWhetherPaid(order)).toBe(true);

    expect(kit.delivered).toEqual([order]);
    expect(await kit.shop.askWhetherPaid(order)).toBe(true);
  });

  it("says no about an order nobody opened, and contacts nobody", async () => {
    const kit = aShop();

    expect(await kit.shop.askWhetherPaid("https://elsewhere.example.com/verify")).toBe(false);

    expect(kit.wallet.contacted).toEqual([]);
  });
});

describe("every invoice shown for an order can still pay it", () => {
  it("shows a reloaded checkout the same invoice", async () => {
    const kit = aShop();
    const order = await kit.shop.createOrder(sats(21), "A-1");
    const first = await kit.shop.requestInvoice(order);
    pass(5 * MINUTE);

    expect(await kit.shop.requestInvoice(order)).toEqual(first);

    expect(kit.wallet.issued).toHaveLength(1);
  });

  it("marks the order paid when the first invoice was paid after all", async () => {
    const kit = aShop();
    const { order, invoice: first } = await shown(kit);
    pass(EXPIRES_IN_SECS + 1);
    await kit.shop.requestInvoice(order);
    expect(kit.wallet.issued).toHaveLength(2);
    first.settled = true;
    pass(MINUTE);

    await kit.shop.reconcile();

    expect(await isPaid(kit, order)).toBe(true);
  });
});

describe("an order is not charged twice", () => {
  it("shows a paid order as paid and no invoice", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    await kit.shop.confirmPayment(order, invoice.preimage);

    expect(await kit.shop.requestInvoice(order)).toEqual({ state: "paid" });
  });

  it("finds a payment nobody noticed before it would mint again", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    invoice.settled = true;
    pass(EXPIRES_IN_SECS + 1);

    expect(await kit.shop.requestInvoice(order)).toEqual({ state: "paid" });

    expect(kit.wallet.issued).toHaveLength(1);
    expect(kit.delivered).toEqual([order]);
  });

  it("asks the buyer to try again when the wallet answers with null", async () => {
    const kit = aShop();
    const order = await kit.shop.createOrder(sats(21), "A-1");
    kit.wallet.answer = () => Response.json(null);

    expect(await kit.shop.requestInvoice(order)).toEqual({ state: "try-again" });
  });

  it("mints nothing while the wallet cannot say whether the first was paid", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    pass(EXPIRES_IN_SECS + 1);
    invoice.answers = () => new Response("", { status: 500 });

    expect(await kit.shop.requestInvoice(order)).toEqual({ state: "try-again" });

    expect(kit.wallet.issued).toHaveLength(1);
  });

  it("mints one invoice for two tabs opened at once, and both show it", async () => {
    const kit = aShop();
    const order = await kit.shop.createOrder(sats(21), "A-1");

    const [one, other] = await Promise.all([kit.shop.requestInvoice(order), kit.shop.requestInvoice(order)]);

    expect(kit.wallet.issued).toHaveLength(1);
    expect(one.state).toBe("payable");
    expect(other).toEqual(one);
  });

  it("mints again after a function that held the lock died", async () => {
    const kit = aShop();
    const order = await kit.shop.createOrder(sats(21), "A-1");
    await kit.store.lockOrder(order, Date.now(), Date.now() + 30_000);
    pass(31);

    expect((await kit.shop.requestInvoice(order)).state).toBe("payable");
  });

  it("delivers once and reports it when both invoices settle", async () => {
    const kit = aShop();
    const { order, invoice: first } = await shown(kit);
    pass(EXPIRES_IN_SECS + 1);
    await kit.shop.requestInvoice(order);
    const second = kit.wallet.issued[1] as Issued;
    first.settled = true;
    second.settled = true;
    pass(MINUTE);

    await kit.shop.reconcile();
    pass(MINUTE);
    await kit.shop.reconcile();
    await kit.shop.confirmPayment(order, second.preimage);
    await kit.shop.confirmPayment(order, first.preimage);

    expect(kit.delivered).toEqual([order]);
    expect(kit.problems.map((problem) => problem.kind)).toEqual(["paid-twice"]);
  });
});

describe("a paid order is always delivered", () => {
  it("delivers once when the page and the scheduled run confirm together", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    invoice.settled = true;

    await Promise.all([kit.shop.confirmPayment(order, invoice.preimage), kit.shop.reconcile()]);

    expect(kit.delivered).toEqual([order]);
    expect(await kit.store.ordersToDeliver(10)).toEqual([]);
  });

  it("delivers on the next run when the function died after marking the order paid", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    await kit.store.markPaid(order, invoice.paymentHash);

    await kit.shop.reconcile();

    expect(kit.delivered).toEqual([order]);
  });

  it("tries a failing delivery again under the same id until it succeeds", async () => {
    const tried: string[] = [];
    const kit = aShop({
      deliver: async (order) => {
        tried.push(order.id);
        if (tried.length < 3) throw new Error("the shop's own system is down");
      },
    });
    const { order, invoice } = await shown(kit);

    await kit.shop.confirmPayment(order, invoice.preimage);
    for (let run = 0; run < 4; run += 1) {
      pass(MINUTE);
      await kit.shop.reconcile();
    }

    expect(tried).toEqual([order, order, order]);
    expect(await kit.store.ordersToDeliver(10)).toEqual([]);
  });
});

describe("a closed page loses no payment", () => {
  it("marks an order paid on the next run", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    invoice.settled = true;
    pass(MINUTE);

    await kit.shop.reconcile();

    expect(await isPaid(kit, order)).toBe(true);
    expect(kit.delivered).toEqual([order]);
  });

  it("finds a payment made in the last second and reported ten minutes later", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    pass(EXPIRES_IN_SECS + MINUTE);
    await kit.shop.reconcile();
    invoice.settled = true;
    pass(9 * MINUTE);

    await kit.shop.reconcile();

    expect(await isPaid(kit, order)).toBe(true);
  });

  it("asks about sixty orders in three runs, even when the first twenty never answer", async () => {
    const kit = aShop({ maxPerRun: 20 });
    for (let one = 0; one < 60; one += 1) {
      await kit.shop.requestInvoice(await kit.shop.createOrder(sats(21), String(one)));
    }
    for (const silent of kit.wallet.issued.slice(0, 20)) {
      silent.answers = () => new Response("", { status: 503 });
    }
    kit.wallet.questions.length = 0;

    for (let run = 0; run < 3; run += 1) {
      pass(MINUTE);
      await kit.shop.reconcile();
      expect(kit.wallet.questions).toHaveLength(20 * (run + 1));
    }

    expect(new Set(kit.wallet.questions).size).toBe(60);
  });
});

describe("a page asks the shop about an order", () => {
  it("hears that nobody knows when the wallet gives no clear answer", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    pass(3);
    expect(await kit.shop.askWhetherPaid(order)).toBe(false);

    invoice.answers = () => Response.json({ settled: true, preimage: null, pr: invoice.bolt11 });
    pass(3);
    expect(await kit.shop.askWhetherPaid(order)).toBeNull();
  });
});

describe("nothing keeps a scheduled run from the rest of its work", () => {
  it("asks about open orders when the store cannot note a delivery", async () => {
    const kit = aShop();
    const paid = await shown(kit);
    const closed = await shown(kit);
    await kit.store.markPaid(paid.order, paid.invoice.paymentHash);
    closed.invoice.settled = true;
    vi.spyOn(kit.store, "recordDelivery").mockRejectedValueOnce(new Error("the table is locked"));
    pass(MINUTE);

    await kit.shop.reconcile();
    expect(await isPaid(kit, closed.order)).toBe(true);
    pass(MINUTE);
    await kit.shop.reconcile();

    expect(await kit.store.ordersToDeliver(10)).toEqual([]);
  });

  it("asks about an old order while new ones keep coming", async () => {
    const kit = aShop({ maxPerRun: 2 });
    const { order, invoice } = await shown(kit);
    pass(MINUTE);
    await kit.shop.reconcile();
    invoice.settled = true;
    for (let run = 0; run < 3; run += 1) {
      await shown(kit);
      await shown(kit);
      pass(MINUTE);
      await kit.shop.reconcile();
    }

    expect(await isPaid(kit, order)).toBe(true);
  });

  it("reports the payment of an order whose row is gone and still settles the others", async () => {
    const kit = aShop();
    const gone = await shown(kit);
    const kept = await shown(kit);
    gone.invoice.settled = true;
    kept.invoice.settled = true;
    kit.store.orders.delete(gone.order);
    pass(MINUTE);

    await kit.shop.reconcile();
    pass(MINUTE);
    await kit.shop.reconcile();

    expect(await isPaid(kit, kept.order)).toBe(true);
    expect(kit.problems).toMatchObject([
      { kind: "unresolved", invoice: { paymentHash: gone.invoice.paymentHash } },
    ]);
  });
});

describe("an order is written off only on a clear answer", () => {
  it("still finds the payment of a wallet that was down for two hours", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    pass(EXPIRES_IN_SECS);
    kit.wallet.down = true;
    for (let run = 0; run < 4; run += 1) {
      pass(HOUR / 2);
      await kit.shop.reconcile();
    }
    kit.wallet.down = false;
    invoice.settled = true;
    pass(MINUTE);

    await kit.shop.reconcile();

    expect(await isPaid(kit, order)).toBe(true);
  });

  it("reports an order unresolved after a day of settled without a preimage", async () => {
    const kit = aShop();
    const { order, invoice } = await shown(kit);
    invoice.answers = () => Response.json({ settled: true, preimage: null });
    pass(EXPIRES_IN_SECS + 23 * HOUR);
    await kit.shop.reconcile();
    expect(kit.problems).toEqual([]);
    pass(HOUR);

    await kit.shop.reconcile();
    pass(MINUTE);
    await kit.shop.reconcile();

    expect(kit.problems.map((problem) => problem.kind)).toEqual(["unresolved"]);
    expect(await isPaid(kit, order)).toBe(false);
    expect((await kit.store.invoice(invoice.paymentHash))?.state).toBe("unresolved");
  });

  it("stops asking once an hour has passed and the wallet says unpaid", async () => {
    const kit = aShop();
    const { invoice } = await shown(kit);
    pass(EXPIRES_IN_SECS + HOUR - 1);
    await kit.shop.reconcile();
    expect((await kit.store.invoice(invoice.paymentHash))?.state).toBe("open");
    pass(MINUTE);
    await kit.shop.reconcile();

    expect((await kit.store.invoice(invoice.paymentHash))?.state).toBe("written-off");
  });

  it("does not read an error body served with a 200 as unpaid", async () => {
    const kit = aShop();
    const { invoice } = await shown(kit);
    invoice.answers = () => Response.json({ status: "ERROR", reason: "not found" });
    pass(EXPIRES_IN_SECS + 2 * HOUR);

    await kit.shop.reconcile();

    expect((await kit.store.invoice(invoice.paymentHash))?.state).toBe("open");
  });
});
