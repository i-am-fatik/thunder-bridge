# Every use case, as one program you can run

Generated from `examples/` by [`tools/recipes.ts`](../tools/recipes.ts). Every name in a
recipe below was found by the TypeScript compiler and links to its own entry in
[the reference](api.md), so no link here is written or kept by hand. Run
`node tools/recipes.ts` after changing a recipe, and CI refuses a diff.

| Recipe | Rail | What it is for |
|---|---|---|
| [A checkout with no gateway and no server](#checkout-without-a-gateway) | `none` | Take small payments into your own wallet from a function, a table and a schedule |
| [A price named in dollars, paid in bitcoin](#fiat-checkout) | `rails.lightning` | Charge 0.21 USD without ever converting it yourself |
| [A lightning address of your own](#pay-me) | `rails.lightning` | Print one QR that never expires and lets the payer choose what to give |
| [Pick a wait back up after a reload](#resume-a-wait) | `rails.lightning` | Carry on waiting for an invoice you already minted, holding nothing but its id and its payment hash |
| [Run the gateway in your own process](#run-a-gateway) | `gateway` | Keep a gateway inside a runtime you already have, on a unix socket, so nothing new needs hosting |
| [Tip jar on a static page](#tip-jar) | `rails.lightning` | Take a tip with no backend of your own and no wallet of your own |
| [Watch every payment made to one place](#watch-a-place) | `rails.lightning` | See the money arrive at an endpoint nobody is standing in front of |

## <a id="checkout-without-a-gateway"></a>A checkout with no gateway and no server

Take small payments into your own wallet from a function, a table and a schedule. It lives in `examples/checkout-without-a-gateway/main.ts`, and what it claims is asserted in `examples/checkout-without-a-gateway/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-type-msat">Msat</a>, <a href="api.md#thunder-bridge-function-sats">sats</a> } from "thunder-bridge";
import {
  type <a href="api.md#thunder-bridge-shop-type-invoicestate">InvoiceState</a>,
  <a href="api.md#thunder-bridge-shop-class-shop">Shop</a>,
  type <a href="api.md#thunder-bridge-shop-interface-shopconfig">ShopConfig</a>,
  type <a href="api.md#thunder-bridge-shop-interface-shoporder">ShopOrder</a>,
  type <a href="api.md#thunder-bridge-shop-interface-shopstore">ShopStore</a>,
  type <a href="api.md#thunder-bridge-shop-interface-storedinvoice">StoredInvoice</a>,
} from "thunder-bridge/shop";

type Value = string | number | null;
type Row = Record&lt;string, Value&gt;;

export type Sql = (query: string, ...values: Value[]) =&gt; Promise&lt;Row[]&gt;;

export interface Settings {
  LIGHTNING_ADDRESS: string;
  PRINTED_CODES: string;
  NOSTR_SHOP_ID: string;
  NOSTR_RELAYS: string;
}

const NOT_KNOWN_YET = 202;
const PRICES: Record&lt;string, <a href="api.md#thunder-bridge-type-msat">Msat</a>&gt; = { coffee: <a href="api.md#thunder-bridge-function-sats">sats</a>(21) };

export function shopOn(sql: Sql, settings: Settings, walletFetch?: <a href="api.md#thunder-bridge-shop-interface-shopconfig">ShopConfig</a>["walletFetch"]) {
  const printed: Record&lt;string, { leastSats: number; mostSats: number }&gt; = JSON.parse(
    settings.PRINTED_CODES,
  );
  const store = storeOn(sql);
  const shop = new <a href="api.md#thunder-bridge-shop-class-shop">Shop</a>({
    lightningAddress: settings.LIGHTNING_ADDRESS,
    store,
    rangeForPrintedCode: (id) =&gt; {
      const range = Object.hasOwn(printed, id) ? printed[id] : undefined;
      return range === undefined
        ? null
        : { least: <a href="api.md#thunder-bridge-function-sats">sats</a>(range.leastSats), most: sats(range.mostSats) };
    },
    nostrReceipts:
      settings.NOSTR_SHOP_ID === ""
        ? undefined
        : { shopId: settings.NOSTR_SHOP_ID, relays: settings.NOSTR_RELAYS.split(" ") },
    deliver: async (order) =&gt; {
      console.log(`order ${order.<a href="api.md#thunder-bridge-shop-interface-shoporder">id</a>} is paid, hand over: ${order.<a href="api.md#thunder-bridge-shop-interface-shoporder">reference</a>}`);
    },
    reportProblem: async (problem) =&gt; {
      const [paymentHash, orderId] =
        problem.kind === "paid-twice"
          ? [problem.paymentHash, problem.order.<a href="api.md#thunder-bridge-shop-interface-shoporder">id</a>]
          : [problem.invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">paymentHash</a>, problem.invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">orderId</a>];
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
    fetch: (request: Request) =&gt; answer(shop, store, request),
    <a href="api.md#thunder-bridge-shop-class-shop-reconcile">reconcile</a>: () =&gt; shop.reconcile(),
  };
}

async function answer(shop: <a href="api.md#thunder-bridge-shop-class-shop">Shop</a>, store: <a href="api.md#thunder-bridge-shop-interface-shopstore">ShopStore</a>, request: Request): Promise&lt;Response&gt; {
  const [, area, id, action] = new URL(request.url).pathname.split("/");
  const said = request.method === "POST" ? await jsonOf(request) : {};
  const asked = `${request.method} ${area}${id ? "/id" : ""}${action ? `/${action}` : ""}`;

  if (asked === "POST orders") {
    const product = String(said.product);
    const price = Object.hasOwn(PRICES, product) ? PRICES[product] : undefined;
    return price === undefined
      ? Response.json({ error: "not for sale" }, { status: 404 })
      : Response.json({ id: await shop.<a href="api.md#thunder-bridge-shop-class-shop-createorder">createOrder</a>(price, product) }, { status: 201 });
  }
  if (asked === "POST orders/id/invoice") {
    const <a href="api.md#thunder-bridge-shop-interface-shopstore">order</a> = await store.order(id as string);
    return Response.json({ ...(await shop.<a href="api.md#thunder-bridge-shop-class-shop-requestinvoice">requestInvoice</a>(id as string)), what: order?.<a href="api.md#thunder-bridge-shop-interface-shoporder">reference</a> });
  }
  if (asked === "GET orders/id") {
    const paid = await shop.<a href="api.md#thunder-bridge-shop-class-shop-askwhetherpaid">askWhetherPaid</a>(id as string);
    return Response.json({ paid: paid === true }, { status: paid === null ? NOT_KNOWN_YET : 200 });
  }
  if (asked === "POST orders/id/confirm") {
    return Response.json({ paid: await shop.<a href="api.md#thunder-bridge-shop-class-shop-confirmpayment">confirmPayment</a>(id as string, said.preimage) });
  }
  if (asked === "POST phone") {
    const notPaidYet = said.preimage === null;
    const heard = notPaidYet
      ? await shop.<a href="api.md#thunder-bridge-shop-class-shop-expectprintedpayment">expectPrintedPayment</a>(said)
      : await shop.<a href="api.md#thunder-bridge-shop-class-shop-recordprintedpayment">recordPrintedPayment</a>(said);
    return Response.json({ answer: heard ?? "recorded" });
  }

  return new Response("not found", { status: 404 });
}

async function jsonOf(request: Request): Promise&lt;Record&lt;string, unknown&gt;&gt; {
  const said: unknown = await request.json().catch(() =&gt; null);
  return Object(said) as Record&lt;string, unknown&gt;;
}

function storeOn(sql: Sql): <a href="api.md#thunder-bridge-shop-interface-shopstore">ShopStore</a> {
  const wrote = async (query: string, ...values: Value[]) =&gt;
    (await sql(`${query} RETURNING 1`, ...values)).length &gt; 0;

  return {
    addOrder: async ({ id, reference, amountMsat }) =&gt; {
      await sql(
        "INSERT INTO orders (id, reference, amount_msat) VALUES (?, ?, ?)",
        id,
        reference,
        amountMsat,
      );
    },
    order: async (id) =&gt; {
      const [row] = await sql("SELECT * FROM orders WHERE id = ?", id);
      return row === undefined ? null : orderIn(row);
    },
    lockOrder: (id, nowMs, untilMs) =&gt;
      wrote(
        "UPDATE orders SET locked_until_ms = ? WHERE id = ? AND paid_with_hash IS NULL AND locked_until_ms &lt;= ?",
        untilMs,
        id,
        nowMs,
      ),
    unlockOrder: async (id) =&gt; {
      await sql("UPDATE orders SET locked_until_ms = 0 WHERE id = ?", id);
    },
    markPaid: (id, paymentHash, nowMs) =&gt;
      wrote(
        "UPDATE orders SET paid_with_hash = ?, paid_at_ms = ?, to_deliver = 1 WHERE id = ? AND paid_with_hash IS NULL",
        paymentHash,
        nowMs,
        id,
      ),
    ordersToDeliver: async (atMost) =&gt;
      (
        await sql("SELECT * FROM orders WHERE to_deliver = 1 ORDER BY tried_at_ms LIMIT ?", atMost)
      ).map(orderIn),
    recordDelivery: async (id, nowMs, delivered) =&gt; {
      await sql(
        "UPDATE orders SET tried_at_ms = ?, to_deliver = CASE WHEN ? THEN 0 ELSE to_deliver END WHERE id = ?",
        nowMs,
        delivered ? 1 : 0,
        id,
      );
    },
    addInvoice: (invoice, nowMs, maxOpenPrinted) =&gt;
      wrote(
        `INSERT INTO invoices (payment_hash, order_id, printed_code_id, bolt11, verify_url, amount_msat,
           expires_at_secs, nostr_receipt_request, state, added_at_ms, checked_at_ms, closed_at_ms)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
         WHERE ? &gt; (SELECT count(*) FROM invoices WHERE order_id IS NULL AND state = 'open')
         ON CONFLICT DO NOTHING`,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">paymentHash</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">orderId</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">printedCodeId</a>,
        invoice.<a href="api.md#thunder-bridge-page-interface-showninvoice">bolt11</a>,
        invoice.<a href="api.md#thunder-bridge-page-interface-showninvoice">verifyUrl</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">amountMsat</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">expiresAtSecs</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">nostrReceiptRequest</a>,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">state</a>,
        nowMs,
        nowMs,
        invoice.<a href="api.md#thunder-bridge-shop-interface-storedinvoice">state</a> === "open" ? null : nowMs,
        maxOpenPrinted ?? Number.MAX_SAFE_INTEGER,
      ),
    invoice: async (paymentHash) =&gt; {
      const [row] = await sql("SELECT * FROM invoices WHERE payment_hash = ?", paymentHash);
      return row === undefined ? null : invoiceIn(row);
    },
    invoicesAmong: async (paymentHashes) =&gt;
      (
        await sql(
          "SELECT * FROM invoices WHERE payment_hash IN (SELECT value FROM json_each(?))",
          JSON.stringify(paymentHashes),
        )
      ).map(invoiceIn),
    invoicesOf: async (orderId) =&gt;
      (
        await sql(
          "SELECT * FROM invoices WHERE order_id = ? ORDER BY added_at_ms DESC, rowid DESC",
          orderId,
        )
      ).map(invoiceIn),
    invoicesToCheck: async (atMost) =&gt;
      (
        await sql(
          "SELECT * FROM invoices WHERE state = 'open' ORDER BY checked_at_ms LIMIT ?",
          atMost,
        )
      ).map(invoiceIn),
    claimCheck: (paymentHash, nowMs, ifLastCheckedByMs) =&gt;
      wrote(
        "UPDATE invoices SET checked_at_ms = ? WHERE payment_hash = ? AND checked_at_ms &lt;= ?",
        nowMs,
        paymentHash,
        ifLastCheckedByMs,
      ),
    closeInvoice: async (paymentHash, state, nowMs) =&gt; {
      await sql(
        "UPDATE invoices SET state = ?, closed_at_ms = ? WHERE payment_hash = ? AND state &lt;&gt; 'settled'",
        state,
        nowMs,
        paymentHash,
      );
    },
    relayCursor: async (relay) =&gt; {
      const [row] = await sql("SELECT * FROM relays WHERE url = ?", relay);
      return row === undefined
        ? null
        : {
            sinceSecs: Number(row.since_secs),
            untilSecs: row.until_secs === null ? null : Number(row.until_secs),
            nextSinceSecs: Number(row.next_since_secs),
          };
    },
    recordRelayCursor: async (relay, { sinceSecs, untilSecs, nextSinceSecs }) =&gt; {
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

function orderIn(row: Row): <a href="api.md#thunder-bridge-shop-interface-shoporder">ShopOrder</a> {
  return {
    id: String(row.id),
    reference: String(row.reference),
    amountMsat: Number(row.amount_msat),
    paidWithHash: textOrNull(row.paid_with_hash),
  };
}

function invoiceIn(row: Row): <a href="api.md#thunder-bridge-shop-interface-storedinvoice">StoredInvoice</a> {
  return {
    paymentHash: String(row.payment_hash),
    orderId: textOrNull(row.order_id),
    printedCodeId: textOrNull(row.printed_code_id),
    bolt11: String(row.bolt11),
    verifyUrl: String(row.verify_url),
    amountMsat: Number(row.amount_msat),
    expiresAtSecs: Number(row.expires_at_secs),
    nostrReceiptRequest: textOrNull(row.nostr_receipt_request),
    state: row.state as <a href="api.md#thunder-bridge-shop-type-invoicestate">InvoiceState</a>,
  };
}

function textOrNull(value: Value | undefined): string | null {
  return typeof value === "string" ? value : null;
}</code></pre>

- main.ts is the whole shop and names no host, cloudflare.ts and bun.ts only bring a database and a clock
- the price comes from the shop, so a page can only pick what to buy
- an order is paid on a preimage alone, whoever brings it
- sweep finds the payments of closed pages once a minute
- a sale from a printed code is a report, and the wallet has the last word on it

## <a id="fiat-checkout"></a>A price named in dollars, paid in bitcoin

Charge 0.21 USD without ever converting it yourself. It lives in `examples/fiat-checkout/main.ts`, and what it claims is asserted in `examples/fiat-checkout/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-interface-charge">Charge</a>, <a href="api.md#thunder-bridge-function-fiat">fiat</a>, <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a> } from "thunder-bridge";
import { <a href="api.md#thunder-bridge-price-function-coinbase">coinbase</a>, <a href="api.md#thunder-bridge-price-function-kraken">kraken</a>, <a href="api.md#thunder-bridge-price-function-medianof">medianOf</a> } from "thunder-bridge/price";

export const DEMO_GATEWAY = "https://public.thunder-bridge.agora.gripe";

export async function checkout(
  into: { innerHTML: string },
  charge: <a href="api.md#thunder-bridge-interface-charge">Charge</a> = {
    paidTo: ["iamfatik@blink.sv"],
    amount: <a href="api.md#thunder-bridge-function-fiat">fiat</a>("0.21", "USD", {
      rate: <a href="api.md#thunder-bridge-price-function-medianof">medianOf</a>([<a href="api.md#thunder-bridge-price-function-coinbase">coinbase</a>(), <a href="api.md#thunder-bridge-price-function-kraken">kraken</a>()], { maxSpreadBps: 50 }),
      spreadBps: 100,
    }),
  },
  via = DEMO_GATEWAY,
): Promise&lt;string | null&gt; {
  const gateway = new <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a>(via);

  const asked = await gateway.<a href="api.md#thunder-bridge-class-thunderbridge-requestpayment">requestPayment</a>(charge);

  into.innerHTML = asked.<a href="api.md#thunder-bridge-interface-paymentrequest">qr</a>;

  await asked.<a href="api.md#thunder-bridge-interface-paymentrequest">paid</a>();

  return await asked.<a href="api.md#thunder-bridge-interface-paymentrequest">prove</a>();
}</code></pre>

- the price stays in dollars and becomes millisatoshi at the moment the invoice is minted
- the rate is the median of the venues you name, refused when they disagree by more than you allow
- the spread over the rate is yours to set, because a lightning invoice lives an hour
- everything after the price is the tip jar unchanged, so pricing in fiat costs the flow nothing

## <a id="pay-me"></a>A lightning address of your own

Print one QR that never expires and lets the payer choose what to give. It lives in `examples/pay-me/main.ts`, and what it claims is asserted in `examples/pay-me/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-type-handler">Handler</a>, type <a href="api.md#thunder-bridge-interface-range">Range</a>, <a href="api.md#thunder-bridge-function-sats">sats</a>, <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a> } from "thunder-bridge";
import { <a href="api.md#thunder-bridge-qr-function-lnurlendpointtosvg">lnurlEndpointToSvg</a> } from "thunder-bridge/qr";

export const DEMO_GATEWAY = "https://public.thunder-bridge.agora.gripe";

export function payMe(
  into: { innerHTML: string },
  endpoint: string,
  secret: string,
  watchSecret: string,
  paidTo: string | string[] = ["iamfatik@blink.sv"],
  range: <a href="api.md#thunder-bridge-interface-range">Range</a> = { least: <a href="api.md#thunder-bridge-function-sats">sats</a>(21), most: sats(210_000) },
  via = DEMO_GATEWAY,
): <a href="api.md#thunder-bridge-type-handler">Handler</a> {
  const gateway = new <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a>(via);

  into.innerHTML = <a href="api.md#thunder-bridge-qr-function-lnurlendpointtosvg">lnurlEndpointToSvg</a>(endpoint);

  return gateway.<a href="api.md#thunder-bridge-class-thunderbridge-serve">serve</a>.<a href="api.md#thunder-bridge-class-serve-lnurlpay">lnurlPay</a>({ paidTo, amount: range, secret, watchSecret, gatewayMints: true });
}</code></pre>

- the endpoint is a fetch handler, so it mounts on anything that speaks Request and Response
- a range instead of one amount is what makes a wallet offer a field to type in
- the QR carries your own url, so the addresses behind it can change without reprinting it
- the secret signs the callback, so nobody else can make the endpoint mint on your wallets
- the watch secret is a second, weaker key, and watch-a-place is what reads it
- gatewayMints is asked for by name because this endpoint answers on localhost, where no gateway could poll a verify endpoint of yours

## <a id="resume-a-wait"></a>Pick a wait back up after a reload

Carry on waiting for an invoice you already minted, holding nothing but its id and its payment hash. It lives in `examples/resume-a-wait/main.ts`, and what it claims is asserted in `examples/resume-a-wait/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-interface-held">Held</a>, <a href="api.md#thunder-bridge-function-provesettlement">proveSettlement</a>, <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a> } from "thunder-bridge";
import { <a href="api.md#thunder-bridge-qr-function-invoicetosvg">invoiceToSvg</a> } from "thunder-bridge/qr";

export const DEMO_GATEWAY = "https://public.thunder-bridge.agora.gripe";

export async function resumeAWait(
  into: { innerHTML: string },
  held: <a href="api.md#thunder-bridge-interface-held">Held</a>,
  via = DEMO_GATEWAY,
): Promise&lt;string | null&gt; {
  const gateway = new <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a>(via);

  const asked = await gateway.<a href="api.md#thunder-bridge-class-thunderbridge-payment">payment</a>(held);
  if (asked?.<a href="api.md#thunder-bridge-interface-mintedpayment">kind</a> !== "minted") {
    throw new Error(`${held.<a href="api.md#thunder-bridge-interface-held">id</a>} is not an invoice this gateway minted`);
  }

  into.innerHTML = <a href="api.md#thunder-bridge-qr-function-invoicetosvg">invoiceToSvg</a>(asked.<a href="api.md#thunder-bridge-interface-mintedpayment">bolt11</a>);

  await gateway.<a href="api.md#thunder-bridge-class-thunderbridge-settled">settled</a>(held);

  return await <a href="api.md#thunder-bridge-function-provesettlement">proveSettlement</a>(asked, { paidTo: [asked.<a href="api.md#thunder-bridge-interface-mintedpayment">lnAddress</a>], <a href="api.md#thunder-bridge-interface-mintedpayment">amountMsat</a>: asked.amountMsat });
}</code></pre>

- the id and the payment hash are the whole handle, so a page that reloads keeps nothing else, and the hash is what every answer is checked against
- payment reads the invoice back and the QR redraws from its own bolt11
- settled opens the socket again, so a payment made while nobody watched still arrives
- the proof takes the invoice as it was read, because nothing it checks changes when the money lands

## <a id="run-a-gateway"></a>Run the gateway in your own process

Keep a gateway inside a runtime you already have, on a unix socket, so nothing new needs hosting. It lives in `examples/run-a-gateway/main.ts`, and what it claims is asserted in `examples/run-a-gateway/main.test.ts`.

<pre><code>import { type Service, start } from "../../src/index.ts";
import { Ledger } from "../../src/ledger.ts";
import { Store } from "../../src/store.ts";

export async function runAGateway(
  key: Uint8Array,
  socket = "./gateway.sock",
  ledgerPath = "./ledger.db",
): Promise&lt;Service&gt; {
  const ledger = new Ledger(ledgerPath, key);
  const store = new Store(ledger, key);
  const gateway = await start({ key, socket, mints: true }, store);

  return {
    at: gateway.at,
    stop: async () =&gt; {
      await gateway.stop();
      store.close();
    },
  };
}</code></pre>

- a ledger, a store and start are the whole boot, and only the cluster key has no default
- a unix socket opens no TCP port, so the file's permissions are the only way in
- mints is opt-in, a gateway that only watches never sees an address or an amount
- the key must outlive the process, because every fact in the ledger is signed under it

## <a id="tip-jar"></a>Tip jar on a static page

Take a tip with no backend of your own and no wallet of your own. It lives in `examples/tip-jar/main.ts`, and what it claims is asserted in `examples/tip-jar/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-interface-charge">Charge</a>, <a href="api.md#thunder-bridge-function-sats">sats</a>, <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a> } from "thunder-bridge";

export const DEMO_GATEWAY = "https://public.thunder-bridge.agora.gripe";

export async function tipJar(
  into: { innerHTML: string },
  charge: <a href="api.md#thunder-bridge-interface-charge">Charge</a> = { paidTo: ["iamfatik@blink.sv"], amount: <a href="api.md#thunder-bridge-function-sats">sats</a>(21) },
  via = DEMO_GATEWAY,
): Promise&lt;string | null&gt; {
  const gateway = new <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a>(via);

  const asked = await gateway.<a href="api.md#thunder-bridge-class-thunderbridge-requestpayment">requestPayment</a>(charge);

  into.innerHTML = asked.<a href="api.md#thunder-bridge-interface-paymentrequest">qr</a>;

  await asked.<a href="api.md#thunder-bridge-interface-paymentrequest">paid</a>();

  return await asked.<a href="api.md#thunder-bridge-interface-paymentrequest">prove</a>();
}</code></pre>

- one call mints the invoice, proves it against the recipient's own domain and draws the QR
- the QR is an SVG string, so any container that takes innerHTML can hold it
- paid asks the gateway and prove asks the recipient's own server, and only the second is evidence
- who is paid, how much and which gateway all have a default, so the whole jar is one call

## <a id="watch-a-place"></a>Watch every payment made to one place

See the money arrive at an endpoint nobody is standing in front of. It lives in `examples/watch-a-place/main.ts`, and what it claims is asserted in `examples/watch-a-place/main.test.ts`.

<pre><code>import { type <a href="api.md#thunder-bridge-type-payment">Payment</a>, <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a> } from "thunder-bridge";

export const DEMO_GATEWAY = "https://public.thunder-bridge.agora.gripe";

export function watchAPlace(
  watchSecret: string,
  onPayment: (settled: <a href="api.md#thunder-bridge-type-payment">Payment</a>) =&gt; void,
  via = DEMO_GATEWAY,
): () =&gt; void {
  const gateway = new <a href="api.md#thunder-bridge-class-thunderbridge">ThunderBridge</a>(via);
  const stop = gateway.<a href="api.md#thunder-bridge-class-thunderbridge-follow">follow</a>(watchSecret, { onPayment });

  return stop;
}</code></pre>

- the watch secret is the only handle, and it never travels in a QR
- the recent settlements replay on connect, then it runs live
- it reconnects on its own, and the function it returns is how you stop
- watching is a different program from serving, so it holds no secret that mints
