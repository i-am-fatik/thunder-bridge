import { type Msat, sats } from "thunder-bridge";
import {
  type InvoiceState,
  Shop,
  type ShopConfig,
  type ShopOrder,
  type ShopStore,
  type StoredInvoice,
} from "thunder-bridge/shop";

type Value = string | number | null;
type Row = Record<string, Value>;

export type Sql = (query: string, ...values: Value[]) => Promise<Row[]>;

export interface Settings {
  LIGHTNING_ADDRESS: string;
  PRINTED_CODES: string;
  NOSTR_SHOP_ID: string;
  NOSTR_RELAYS: string;
}

const NOT_KNOWN_YET = 202;
const PRICES: Record<string, Msat> = { coffee: sats(21) };

export function shopOn(sql: Sql, settings: Settings, walletFetch?: ShopConfig["walletFetch"]) {
  const printed: Record<string, { leastSats: number; mostSats: number }> = JSON.parse(
    settings.PRINTED_CODES,
  );
  const store = storeOn(sql);
  const shop = new Shop({
    lightningAddress: settings.LIGHTNING_ADDRESS,
    store,
    rangeForPrintedCode: (id) => {
      const range = Object.hasOwn(printed, id) ? printed[id] : undefined;
      return range === undefined
        ? null
        : { least: sats(range.leastSats), most: sats(range.mostSats) };
    },
    nostrReceipts:
      settings.NOSTR_SHOP_ID === ""
        ? undefined
        : { shopId: settings.NOSTR_SHOP_ID, relays: settings.NOSTR_RELAYS.split(" ") },
    deliver: async (order) => {
      console.log(`order ${order.id} is paid, hand over: ${order.reference}`);
    },
    reportProblem: async (problem) => {
      const [paymentHash, orderId] =
        problem.kind === "paid-twice"
          ? [problem.paymentHash, problem.order.id]
          : [problem.invoice.paymentHash, problem.invoice.orderId];
      await sql(
        "INSERT INTO problems (payment_hash, kind, order_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
        paymentHash,
        problem.kind,
        orderId,
      );
    },
    walletFetch,
  });

  return {
    fetch: (request: Request) => answer(shop, store, request),
    reconcile: () => shop.reconcile(),
  };
}

async function answer(shop: Shop, store: ShopStore, request: Request): Promise<Response> {
  const [, area, id, action] = new URL(request.url).pathname.split("/");
  const said = request.method === "POST" ? await jsonOf(request) : {};
  const asked = `${request.method} ${area}${id ? "/id" : ""}${action ? `/${action}` : ""}`;

  if (asked === "POST orders") {
    const product = String(said.product);
    const price = Object.hasOwn(PRICES, product) ? PRICES[product] : undefined;
    return price === undefined
      ? Response.json({ error: "not for sale" }, { status: 404 })
      : Response.json({ id: await shop.createOrder(price, product) }, { status: 201 });
  }
  if (asked === "POST orders/id/invoice") {
    const order = await store.order(id as string);
    return Response.json({ ...(await shop.requestInvoice(id as string)), what: order?.reference });
  }
  if (asked === "GET orders/id") {
    const paid = await shop.askWhetherPaid(id as string);
    return Response.json({ paid: paid === true }, { status: paid === null ? NOT_KNOWN_YET : 200 });
  }
  if (asked === "POST orders/id/confirm") {
    return Response.json({ paid: await shop.confirmPayment(id as string, said.preimage) });
  }
  if (asked === "POST phone") {
    const notPaidYet = said.preimage === null;
    const heard = notPaidYet
      ? await shop.expectPrintedPayment(said)
      : await shop.recordPrintedPayment(said);
    return Response.json({ answer: heard ?? "recorded" });
  }

  return new Response("not found", { status: 404 });
}

async function jsonOf(request: Request): Promise<Record<string, unknown>> {
  const said: unknown = await request.json().catch(() => null);
  return Object(said) as Record<string, unknown>;
}

function storeOn(sql: Sql): ShopStore {
  const wrote = async (query: string, ...values: Value[]) =>
    (await sql(`${query} RETURNING 1`, ...values)).length > 0;

  return {
    addOrder: async ({ id, reference, amountMsat }) => {
      await sql(
        "INSERT INTO orders (id, reference, amount_msat) VALUES (?, ?, ?)",
        id,
        reference,
        amountMsat,
      );
    },
    order: async (id) => {
      const [row] = await sql("SELECT * FROM orders WHERE id = ?", id);
      return row === undefined ? null : orderIn(row);
    },
    lockOrder: (id, nowMs, untilMs) =>
      wrote(
        "UPDATE orders SET locked_until_ms = ? WHERE id = ? AND paid_with_hash IS NULL AND locked_until_ms <= ?",
        untilMs,
        id,
        nowMs,
      ),
    unlockOrder: async (id) => {
      await sql("UPDATE orders SET locked_until_ms = 0 WHERE id = ?", id);
    },
    markPaid: (id, paymentHash, nowMs) =>
      wrote(
        "UPDATE orders SET paid_with_hash = ?, paid_at_ms = ?, to_deliver = 1 WHERE id = ? AND paid_with_hash IS NULL",
        paymentHash,
        nowMs,
        id,
      ),
    ordersToDeliver: async (atMost) =>
      (
        await sql("SELECT * FROM orders WHERE to_deliver = 1 ORDER BY tried_at_ms LIMIT ?", atMost)
      ).map(orderIn),
    recordDelivery: async (id, nowMs, delivered) => {
      await sql(
        "UPDATE orders SET tried_at_ms = ?, to_deliver = CASE WHEN ? THEN 0 ELSE to_deliver END WHERE id = ?",
        nowMs,
        delivered ? 1 : 0,
        id,
      );
    },
    addInvoice: (invoice, nowMs, maxOpenPrinted) =>
      wrote(
        `INSERT INTO invoices (payment_hash, order_id, printed_code_id, bolt11, verify_url, amount_msat,
           expires_at_secs, nostr_receipt_request, state, added_at_ms, checked_at_ms, closed_at_ms)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
         WHERE ? > (SELECT count(*) FROM invoices WHERE order_id IS NULL AND state = 'open')
         ON CONFLICT DO NOTHING`,
        invoice.paymentHash,
        invoice.orderId,
        invoice.printedCodeId,
        invoice.bolt11,
        invoice.verifyUrl,
        invoice.amountMsat,
        invoice.expiresAtSecs,
        invoice.nostrReceiptRequest,
        invoice.state,
        nowMs,
        nowMs,
        invoice.state === "open" ? null : nowMs,
        maxOpenPrinted ?? Number.MAX_SAFE_INTEGER,
      ),
    invoice: async (paymentHash) => {
      const [row] = await sql("SELECT * FROM invoices WHERE payment_hash = ?", paymentHash);
      return row === undefined ? null : invoiceIn(row);
    },
    invoicesAmong: async (paymentHashes) =>
      (
        await sql(
          "SELECT * FROM invoices WHERE payment_hash IN (SELECT value FROM json_each(?))",
          JSON.stringify(paymentHashes),
        )
      ).map(invoiceIn),
    invoicesOf: async (orderId) =>
      (
        await sql(
          "SELECT * FROM invoices WHERE order_id = ? ORDER BY added_at_ms DESC, rowid DESC",
          orderId,
        )
      ).map(invoiceIn),
    invoicesToCheck: async (atMost) =>
      (
        await sql(
          "SELECT * FROM invoices WHERE state = 'open' ORDER BY checked_at_ms LIMIT ?",
          atMost,
        )
      ).map(invoiceIn),
    claimCheck: (paymentHash, nowMs, ifLastCheckedByMs) =>
      wrote(
        "UPDATE invoices SET checked_at_ms = ? WHERE payment_hash = ? AND checked_at_ms <= ?",
        nowMs,
        paymentHash,
        ifLastCheckedByMs,
      ),
    closeInvoice: async (paymentHash, state, nowMs) => {
      await sql(
        "UPDATE invoices SET state = ?, closed_at_ms = ? WHERE payment_hash = ? AND state <> 'settled'",
        state,
        nowMs,
        paymentHash,
      );
    },
    relayCursor: async (relay) => {
      const [row] = await sql("SELECT * FROM relays WHERE url = ?", relay);
      return row === undefined
        ? null
        : {
            sinceSecs: Number(row.since_secs),
            untilSecs: row.until_secs === null ? null : Number(row.until_secs),
            nextSinceSecs: Number(row.next_since_secs),
          };
    },
    recordRelayCursor: async (relay, { sinceSecs, untilSecs, nextSinceSecs }) => {
      await sql(
        `INSERT INTO relays (url, since_secs, until_secs, next_since_secs) VALUES (?, ?, ?, ?)
         ON CONFLICT (url) DO UPDATE SET
           since_secs = excluded.since_secs, until_secs = excluded.until_secs,
           next_since_secs = excluded.next_since_secs`,
        relay,
        sinceSecs,
        untilSecs,
        nextSinceSecs,
      );
    },
  };
}

function orderIn(row: Row): ShopOrder {
  return {
    id: String(row.id),
    reference: String(row.reference),
    amountMsat: Number(row.amount_msat),
    paidWithHash: textOrNull(row.paid_with_hash),
  };
}

function invoiceIn(row: Row): StoredInvoice {
  return {
    paymentHash: String(row.payment_hash),
    orderId: textOrNull(row.order_id),
    printedCodeId: textOrNull(row.printed_code_id),
    bolt11: String(row.bolt11),
    verifyUrl: String(row.verify_url),
    amountMsat: Number(row.amount_msat),
    expiresAtSecs: Number(row.expires_at_secs),
    nostrReceiptRequest: textOrNull(row.nostr_receipt_request),
    state: row.state as InvoiceState,
  };
}

function textOrNull(value: Value | undefined): string | null {
  return typeof value === "string" ? value : null;
}
