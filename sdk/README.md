# thunder-bridge

[![npm](https://img.shields.io/npm/v/thunder-bridge)](https://www.npmjs.com/package/thunder-bridge)
[![ci](https://github.com/i-am-fatik/thunder-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/i-am-fatik/thunder-bridge/actions/workflows/ci.yml)

Take Bitcoin Lightning payments in a JavaScript app, paid straight into your own
wallet. There is no Lightning node to run, and nobody holds the money on the way.

The payer's page asks your wallet whether the invoice was paid and hands your shop the
preimage, the secret only a paid invoice reveals. Your shop needs a few functions, a small
database and a schedule that runs once a minute.

## Install

```bash
npm install thunder-bridge
```

## Quick start

On your server:

```ts
import { sats } from "thunder-bridge";
import { Shop, type ShopStore } from "thunder-bridge/shop";

declare const store: ShopStore;
declare function handOver(orderId: string): Promise<void>;

const shop = new Shop({
  lightningAddress: "you@wallet.example", // your own Lightning address
  store,
  deliver: (order) => handOver(order.id),
  reportProblem: async (problem) => console.warn(problem.kind),
});

const id = await shop.createOrder(sats(21), "coffee");
const answer = await shop.requestInvoice(id);
```

When `answer.state` is `"payable"`, send `answer.invoice` to the payer's page. There:

```ts
import { type ShownInvoice, watchInvoice } from "thunder-bridge/page";
import { invoiceToSvg } from "thunder-bridge/qr";

declare const invoice: ShownInvoice;
declare function sendToShop(preimage: string | null): Promise<void>;

const target = document.querySelector("#qr");
if (target !== null) {
  target.innerHTML = invoiceToSvg(invoice.bolt11);
}

const watched = await watchInvoice(invoice);
if (watched.state === "paid") {
  await sendToShop(watched.preimage);
}
```

Your shop passes that preimage to `shop.confirmPayment(id, preimage)`. If the browser cannot read your
wallet's answers, `watchInvoice` never ends. Give it an `askShop` that returns what
`shop.askWhetherPaid(id)` says, and it ends through your shop. Call `shop.reconcile()` once a
minute. It finds the payments of pages that were closed, a few on each run, so you usually hear of
such a payment within a minute, and later when many invoices are open.
`deliver` can be called more than once for an order, and `reconcile` calls it again until it succeeds.
Recognise a repeat by `order.id`.

The package ships no storage, so `store` is a `ShopStore` you write.
[The recipe](https://github.com/i-am-fatik/thunder-bridge/tree/main/examples/checkout-without-a-gateway)
is a whole shop that runs on Cloudflare Workers or on Bun, with a `ShopStore` for D1 and SQLite. It
also shows [how to try a paid order without paying](https://github.com/i-am-fatik/thunder-bridge/tree/main/examples/checkout-without-a-gateway#try-it-without-paying).

## What it does

| You want to | Call |
|---|---|
| sell from your server and be told when it is paid | `Shop` in `thunder-bridge/shop` |
| show an invoice and see it paid | `watchInvoice` in `thunder-bridge/page` |
| be paid from a printed QR | `printedLink` and `startPrintedPayment` in `thunder-bridge/page` |
| only get an invoice from a Lightning address | `invoiceFrom` |

An amount is `sats(21)`, `msat(21_000)` or `fiat("4.99", "EUR")`. TypeScript refuses a bare number.
Plain JavaScript does not, and there `21` means 21 millisatoshi. A fiat price is converted when the
order is created.

## Which wallets work

The wallet behind your address has to release the preimage over LUD-21.

| Lightning address on | Ends with |
|---|---|
| Blink | `@blink.sv` |
| Alby | `@getalby.com` |
| coinos | `@coinos.io`, `@coinos.pro` |
| Minibits | `@minibits.cash` |
| Speed | `@speed.app` |
| Cake, Breez, Blitz | `@cake.cash`, `@breez.tips`, `@blitzwalletapp.com` |
| a BTCPay Server of your own | your domain, from v2.3.8 |

Wallet of Satoshi, Strike, Cash App, ZBD, Primal, Fountain, LNbits, ZEUS Pay and
ecash.love release no preimage, so an address there is refused before anybody pays.
This list was last surveyed 2026-08-12. [docs/lud21-coverage.md](../docs/lud21-coverage.md) says how,
and names more wallets that do not work.

## What the proof covers

An order is paid only when somebody, whoever it is, brings the preimage of the invoice your shop
asked for itself. The proof does not cover a wallet provider that lies.
[docs/proving-a-payment.md](../docs/proving-a-payment.md#who-you-still-have-to-trust) says who you
still have to trust.

## Errors

| Error | When |
|---|---|
| `AmountError` | a price cannot be held exactly. Its `code` says why |
| `NoWalletAvailableError` | no address given to `invoiceFrom` can give a provable invoice. `wallets` lists each one it tried and its reason |
| `PlainFetchNeededError` | the runtime cannot pin a connection and you did not pass `plainFetch` |
| `SellerWalletError` | a printed QR cannot be paid, or `printedLink` was given one nobody could pay. Its `reason` says why |
| `Error` | a `fiat` price has no rate, because fewer than two exchanges quote the currency or they are more than 2 percent apart |

`instanceof` holds only within one import. `AmountError.is(error)` holds across all of them.

## Imports and runtimes

| Import | What it is for |
|---|---|
| `thunder-bridge` | amounts, invoice decoding, the preimage check and `invoiceFrom` |
| `thunder-bridge/shop` | orders and printed codes, on your server or in a function |
| `thunder-bridge/page` | the payer's page and invoice decoding, for a browser |
| `thunder-bridge/qr` | an invoice, a link or any text as an SVG or a data URL |
| `thunder-bridge/price` | the exchanges behind `fiat`, for pricing off your own book instead |

It runs on Bun, on Node 22.12 or newer and on Cloudflare Workers, and `thunder-bridge/page` and
`thunder-bridge/qr` run in a browser. `invoiceFrom` and `Shop` check every address a wallet's
hostname resolves to and pin the connection to it, which Node and Bun can do. Cloudflare Workers
cannot, so there you pass `plainFetch` as `walletFetch` and go without the pin. Set the
`"nodejs_compat"` flag there too. Without it, a Worker with a compatibility date before 2026-08-04
refuses every wallet as `unreachable`.

## Bank transfers, NWC and the gateway

Version 4 has none of them. [3.0.1](https://www.npmjs.com/package/thunder-bridge/v/3.0.1) is
the last version that does, and it gets no more fixes. Do not take NWC payments with it,
because it can count an unpaid invoice as paid.

## More

- [docs/api.md](../docs/api.md) - every export, generated from the code
- [docs/proving-a-payment.md](../docs/proving-a-payment.md) - what is checked, and who you
  still have to trust
- [docs/lud21-coverage.md](../docs/lud21-coverage.md) - which wallets release a preimage,
  and how that was measured
- [CHANGELOG.md](CHANGELOG.md) - what changed in each version, and how to move to 4.0
- [issues](https://github.com/i-am-fatik/thunder-bridge/issues) - bugs and questions

[MIT](../LICENSE).
