# A checkout with no gateway

A payer pays straight into your own Lightning wallet. The shop is a few functions, four tables
and a schedule that runs once a minute. `main.ts` is the shop and `page.ts` is the payer's
page. The two hosts below serve them and bring a database and a clock.

It sells one thing, a coffee for 21 sats. To sell your own, change `PRICES` in `main.ts`, the button
in `public/index.html` and the `buy` call in `page.ts`. `deliver` in `main.ts` only writes a paid order
to the log, so put your own handover there.

Your wallet has to release the preimage over LUD-21.
[These wallets do](https://github.com/i-am-fatik/thunder-bridge/blob/main/sdk/README.md#which-wallets-work).

Copy this folder out of the repository and run the commands in the copy, because the repository is
itself a package called `thunder-bridge`. Leave `main.test.ts` and `bun.fixture.ts` behind, they
only run inside the repository.

## On Cloudflare Workers

1. `npm install thunder-bridge && npm install --save-dev wrangler esbuild`
2. Put your Lightning address into `LIGHTNING_ADDRESS` in `wrangler.jsonc`
3. `npx wrangler d1 create shop --binding SHOP`, which writes the id into `wrangler.jsonc`
4. `npx wrangler d1 execute shop --remote --file schema.sql`
5. `npx wrangler deploy`

## On any small server with Bun

1. `bun add thunder-bridge`
2. `LIGHTNING_ADDRESS=you@wallet.example bun bun.ts`

Put something that speaks https in front of port 3000. The database is `shop.sqlite` in the folder you
start it from. New rows wait in `shop.sqlite-wal`, so back it up with
`sqlite3 shop.sqlite ".backup copy.sqlite"` and not by copying the one file.

## Try it without paying

Click the button in your shop and leave the invoice unpaid. The address bar then ends with `?order=`
and the id of the order. Put that id in place of every `ORDER` below. The first command adds an invoice
whose preimage is 64 zeros, and the second hands that preimage in, as the payer's page does after a
payment:

```sh
sqlite3 shop.sqlite "INSERT INTO invoices (payment_hash, order_id, bolt11, verify_url, amount_msat, expires_at_secs, state, added_at_ms) VALUES ('66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925', 'ORDER', '', '', 21000, 0, 'written-off', 0)"
curl -d '{"preimage":"0000000000000000000000000000000000000000000000000000000000000000"}' http://localhost:3000/orders/ORDER/confirm
```

The answer is `{"paid":true}`, the handover is in the log and the page says "Paid, thank you" once you
reload it. Then take the order out again, or it stays in `takings`:

```sh
sqlite3 shop.sqlite "DELETE FROM orders WHERE id = 'ORDER'; DELETE FROM invoices WHERE order_id = 'ORDER'"
```

On Cloudflare put `npx wrangler d1 execute shop --remote --command` in place of `sqlite3 shop.sqlite`,
and the address of your shop in place of `http://localhost:3000`.

This tries your shop and not your wallet, so buy one thing for real before you open.

## A printed QR

`LIGHTNING_ADDRESS=you@wallet.example bun print.ts https://your.shop table-4 5000` writes
`table-4.svg`, a code for 5000 sats, and prints an entry for `PRINTED_CODES`. `node print.ts` does the
same from Node 22.18 on. Add a last number to let the payer choose up to it. It asks your wallet for
an invoice first and writes no file when there is none, because a printed code cannot be corrected.

`PRINTED_CODES` is one JSON object with all the entries in it. On Bun it is a variable next to
`LIGHTNING_ADDRESS`: `PRINTED_CODES='{"0123456789abcdef01234567":{"leastSats":5000,"mostSats":5000}}'`.
In `wrangler.jsonc` it is the same text in quotes, with `\"` for each quote inside. Start or deploy the
shop again after you change it. Look at your printed codes now and then, because anyone can stick
another one over them.

## Who paid

`SELECT * FROM takings` lists every paid order once, and every sale from a printed code under the
id of that code. `SELECT * FROM problems` lists what needs you. `paid-twice` is a second payment for one order,
which `takings` leaves out. `unresolved` is an invoice your wallet gave no clear answer about until a
day after it ran out. A row in `takings` that says `reported by a phone` came from a printed code and
[can be faked](https://github.com/i-am-fatik/thunder-bridge/blob/main/docs/proving-a-payment.md#what-follows-from-that),
so look for it in your wallet.

## Receipts

With `NOSTR_SHOP_ID` and three or more `NOSTR_RELAYS`, a wallet that supports Nostr zaps publishes a
receipt for every payment, and the schedule looks there for the payments of closed pages before it
asks the wallet. Other wallets publish none and are asked as before. Give `print.ts` the same two
values, or a printed code asks for no receipt. Receipts are public: anyone can read the amounts and
add up your sales. Leave `NOSTR_SHOP_ID` empty to have none.
`randomShopId()` from `thunder-bridge/shop` makes one.

## What this shop holds

None of it can spend what you were paid. Whoever controls the function can change
`LIGHTNING_ADDRESS`, and then later payments go to them.

A name that ends in `_ms` is a time in unix milliseconds, one that ends in `_secs` in unix seconds.

| Name | What it is |
| --- | --- |
| `LIGHTNING_ADDRESS` | your Lightning address, which is public |
| `PRINTED_CODES` | what each printed code may be paid with, in sats, `{}` for none |
| `NOSTR_SHOP_ID` | a public id that only names the shop, empty for no receipts |
| `NOSTR_RELAYS` | where receipts are read, three or more `wss` addresses with one space between them |
| `orders.id` | a random id, the page goes by it |
| `orders.reference` | what was bought |
| `orders.amount_msat` | the price |
| `orders.paid_with_hash` | the payment hash that paid it |
| `orders.paid_at_ms` | when |
| `orders.locked_until_ms` | until when one request alone may ask for its invoice |
| `orders.to_deliver` | whether it still has to be handed over |
| `orders.tried_at_ms` | the last attempt to hand it over |
| `invoices.payment_hash` | the hash of a preimage, not the preimage |
| `invoices.order_id` | the order it was made for |
| `invoices.printed_code_id` | the id of the printed code it was made for |
| `invoices.bolt11` | the invoice, which can only be paid |
| `invoices.verify_url` | where your wallet says whether it was paid |
| `invoices.amount_msat` | its amount |
| `invoices.expires_at_secs` | when it runs out, at most a week ahead for one a phone told the shop of before it was paid |
| `invoices.nostr_receipt_request` | the public request the receipt answers |
| `invoices.state` | open, settled, written-off or unresolved |
| `invoices.added_at_ms` | when the shop learned of it |
| `invoices.checked_at_ms` | when the wallet was last asked |
| `invoices.closed_at_ms` | when its state was decided |
| `relays.url` | a relay |
| `relays.since_secs` | how far back the read under way goes |
| `relays.until_secs` | where it goes on, empty when it is done |
| `relays.next_since_secs` | how far back the next read goes |
| `problems.payment_hash` | a payment that needs you |
| `problems.kind` | why |
| `problems.order_id` | its order |
