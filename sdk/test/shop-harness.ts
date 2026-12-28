import type { StoredInvoice, ShopOrder, ShopProblem, RelayCursor, ShopStore } from "../src/shop";
import { Shop, type ShopConfig } from "../src/shop";
import { LIGHTNING_ADDRESS, StubWallet } from "./stubs";

type OrderRow = ShopOrder & { lockedUntilMs: number; toDeliver: boolean; triedAtMs: number };
type InvoiceRow = StoredInvoice & { checkedAtMs: number; addedAtMs: number };

export class MemoryStore implements ShopStore {
  readonly orders = new Map<string, OrderRow>();
  readonly invoices = new Map<string, InvoiceRow>();
  readonly relays = new Map<string, RelayCursor>();

  async addOrder(order: ShopOrder) {
    this.orders.set(order.id, { ...order, lockedUntilMs: 0, toDeliver: false, triedAtMs: 0 });
  }

  async order(id: string) {
    const row = this.orders.get(id);
    return row === undefined ? null : asOrder(row);
  }

  async lockOrder(orderId: string, nowMs: number, untilMs: number) {
    const row = this.orders.get(orderId);
    if (row === undefined || row.paidWithHash !== null || row.lockedUntilMs > nowMs) return false;
    row.lockedUntilMs = untilMs;
    return true;
  }

  async unlockOrder(orderId: string) {
    (this.orders.get(orderId) as OrderRow).lockedUntilMs = 0;
  }

  async markPaid(orderId: string, paymentHash: string) {
    const row = this.orders.get(orderId);
    if (row === undefined || row.paidWithHash !== null) return false;
    row.paidWithHash = paymentHash;
    row.toDeliver = true;
    return true;
  }

  async ordersToDeliver(atMost: number) {
    return [...this.orders.values()]
      .filter((row) => row.toDeliver)
      .sort((one, other) => one.triedAtMs - other.triedAtMs)
      .slice(0, atMost)
      .map(asOrder);
  }

  async recordDelivery(orderId: string, nowMs: number, delivered: boolean) {
    const row = this.orders.get(orderId) as OrderRow;
    row.triedAtMs = nowMs;
    row.toDeliver = row.toDeliver && !delivered;
  }

  async addInvoice(invoice: StoredInvoice, nowMs: number, maxOpenPrinted = Infinity) {
    const openPrinted = [...this.invoices.values()].filter(
      (row) => row.orderId === null && row.state === "open",
    ).length;
    if (this.invoices.has(invoice.paymentHash) || openPrinted >= maxOpenPrinted) return false;
    this.invoices.set(invoice.paymentHash, { ...invoice, checkedAtMs: nowMs, addedAtMs: nowMs });
    return true;
  }

  async invoice(paymentHash: string) {
    const row = this.invoices.get(paymentHash);
    return row === undefined ? null : { ...row };
  }

  async invoicesAmong(paymentHashes: string[]) {
    const held = paymentHashes.map((hash) => this.invoices.get(hash));
    return held.filter((row) => row !== undefined).map((row) => ({ ...row }));
  }

  async invoicesOf(orderId: string) {
    return [...this.invoices.values()]
      .filter((row) => row.orderId === orderId)
      .reverse()
      .map((row) => ({ ...row }));
  }

  async invoicesToCheck(atMost: number) {
    return [...this.invoices.values()]
      .filter((row) => row.state === "open")
      .sort((one, other) => one.checkedAtMs - other.checkedAtMs)
      .slice(0, atMost)
      .map((row) => ({ ...row }));
  }

  async claimCheck(paymentHash: string, nowMs: number, ifLastCheckedByMs: number) {
    const row = this.invoices.get(paymentHash) as InvoiceRow;
    if (row.checkedAtMs > ifLastCheckedByMs) return false;
    row.checkedAtMs = nowMs;
    return true;
  }

  async closeInvoice(paymentHash: string, state: "settled" | "written-off" | "unresolved") {
    const row = this.invoices.get(paymentHash) as InvoiceRow;
    if (row.state !== "settled") row.state = state;
  }

  async relayCursor(relay: string) {
    return this.relays.get(relay) ?? null;
  }

  async recordRelayCursor(relay: string, cursor: RelayCursor) {
    this.relays.set(relay, cursor);
  }

  sales() {
    return [...this.invoices.values()].filter(
      (row) => row.orderId === null && row.state === "settled",
    );
  }
}

function asOrder({ id, reference, amountMsat, paidWithHash }: OrderRow): ShopOrder {
  return { id, reference, amountMsat, paidWithHash };
}

export function aShop(config: Partial<ShopConfig> = {}) {
  const wallet = new StubWallet();
  const store = new MemoryStore();
  const delivered: string[] = [];
  const problems: ShopProblem[] = [];
  const shop = new Shop({
    lightningAddress: LIGHTNING_ADDRESS,
    store,
    walletFetch: wallet.walletFetch,
    deliver: async (order) => {
      delivered.push(order.id);
    },
    reportProblem: async (problem) => {
      problems.push(problem);
    },
    ...config,
  });

  return { shop, wallet, store, delivered, problems };
}
