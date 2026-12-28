# Changelog

All notable changes to the `thunder-bridge` npm package are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The package follows semver. This file starts at 0.8.0 and does not carry the
earlier 0.x history forward. Read the number as the next free one on the name, not
as the next step of the 0.7.x line: this is a different client for a different
service that happens to keep the name, and nothing in 0.7.x carries over. The old
changelog stays with the old gateway's repository.

Every version up to 0.7.0 was unpublished from npm on 2026-08-02, so nothing below
this one is installable, and none of those numbers can ever be reused. npm never
releases a version number once it has been published.

## 4.0.0

The gateway is gone, and everything that only worked through it. The payer's page asks the
recipient's wallet and the shop believes the preimage, with nothing of anyone's in between.

3.0.1 is the last version on npm with a gateway, bank transfers and NWC. It stays there and gets no
more fixes. Do not take NWC payments with it: `serve.nwcVerify` and `nwcSettlement` take the
wallet's preimage as proof of payment, and NIP-47 lets a wallet return it for an invoice nobody has
paid yet.

### Added

- `thunder-bridge/shop`, a checkout with no gateway. `Shop` takes orders and printed codes
  over a storage you bring, marks an order paid on a preimage alone, and finds the payments
  of closed pages in `reconcile`, which you call once a minute.
- `thunder-bridge/page`, the payer's page of such a shop. `watchInvoice` asks the recipient's
  wallet every three seconds and proves the answer, `startPrintedPayment` pays a printed QR even
  while the shop is down.
- `plainFetch`, for a runtime that cannot pin a connection, such as Cloudflare Workers. Pass it as
  the third argument of `invoiceFrom` or as `walletFetch` in the settings of `Shop`. Without it
  `invoiceFrom` and `shop.requestInvoice` throw a `PlainFetchNeededError` on Workers.
- Nostr receipts, off unless you set `nostrReceipts`. They are public, so anyone can add up your
  sales.
- A recipe, `examples/checkout-without-a-gateway`, that runs on Cloudflare Workers with D1 or
  on Bun with its own SQLite.

### Removed

- **Breaking.** The entry point `thunder-bridge/bank`, with `bankAgent`, `fioStatement`,
  `BankAgentConfig`, `BankOrder`, `BankTransfer`, `BankTransferParams`, `BankVerifyConfig`, `Credit`,
  `FioConfig` and `Statement`. Nothing replaces it.
- **Breaking.** The entry point `thunder-bridge/nwc`, with `askWallet`, `nwcConnection`,
  `nwcHoldInvoice`, `nwcInvoice`, `nwcPay`, `nwcSettlement`, `nwcVerifyUrl`, `NwcConnection`,
  `NwcInvoice`, `NwcRailConfig` and `NwcVerifyConfig`. Nothing replaces it.
- **Breaking.** `spdToSvg` and `spdToDataUrl` from `thunder-bridge/qr`, the Czech bank QR. `qrToSvg`
  and `qrToDataUrl` still draw any text you give them.
- **Breaking.** From `thunder-bridge`, everything below.

| Removed | Use instead |
|---|---|
| `ThunderBridge`, `ThunderBridgeOptions`, `Gateways`, `GatewaysOptions` | `Shop`. Its `lightningAddress` is one address. Only `invoiceFrom` still takes a list and falls back to the next one |
| `PaymentRequest`, `PaymentRequestInit`, `PaymentRequestOptions` | `shop.requestInvoice` on the server and `watchInvoice` on the page, or `startPrintedPayment` on a page with no server |
| `Charge`, `CreateOptions`, `Quote`, `Minted`, `MintedPayment`, `Payment`, `PaymentStatus`, `Priced`, `Order`, `Leg` | `shop.createOrder` and `shop.requestInvoice` |
| `Held`, `WaitOptions`, `FollowOptions`, `AttendOptions`, `Handover`, `WatchedPayment` | `watchInvoice` on the page, `shop.reconcile` on the schedule |
| `Settlement`, `WebhookHandlers`, `WebhookOptions`, `WebhookCredential`, `Serve`, `Handler` | `deliver` in the settings of `Shop` |
| `Rail`, `Rails`, `RailConfig`, `LightningRailConfig`, `LightningRailSettings` | `Shop` |
| `LightningVerifyConfig`, `VerifyThrough`, `VerifyPath`, `Relayed`, `relayedVerifyUrl`, `answerVerifyChallenge` | nothing, the wallet is asked directly |
| `TriggerConfig`, `TriggerSettings` | `printedLink` and `startPrintedPayment`. `serve.lnurlPay` is gone, so an LNURL code that points at it stops working and has to be printed again |
| `SocketTicket`, `TicketOptions`, `WatchTicketConfig` | nothing, a shop learns of a payment from the page or on its next run |
| `proveOrigin`, `UnverifiedRecipientError`, `Provable` | nothing to call, `Shop` checks every invoice before it is shown |
| `proveSettlement`, `agreesWithItself`, `SelfConsistent` | `shop.askWhetherPaid`, or `preimageMatchesHash` for a preimage you hold |
| `proveWrapped`, `wrapFeeCeiling`, `WrapAllowance`, `WrapRefusedError`, `WrapRefusalCode` | nothing |
| `seal`, `unseal` | nothing, no server of ours holds anything of yours |
| `ProblemError`, `GatewayCheatError`, `GatewayCheatCode`, `IdempotencyConflictError`, `IdempotencyConflict` | nothing, no gateway answers any more |
| `BankRailConfig`, `BankVerifyConfig`, `NwcConnection`, `NwcRailConfig`, `NwcVerifyConfig` | nothing |

- `openapi.yaml` is no longer in the package, because there is no server it describes.
- The recipes `tip-jar`, `pay-me`, `fiat-checkout`, `resume-a-wait`, `watch-a-place` and
  `run-a-gateway`. In `checkout-without-a-gateway` an order covers `tip-jar` and `resume-a-wait`,
  a printed QR covers `pay-me`, and the `takings` view covers `watch-a-place`. For `fiat-checkout`
  pass `fiat(...)` to `shop.createOrder`. Nothing replaces `run-a-gateway`.

### Changed

- **Breaking.** Six names say more, and the code behind them is the same.

| In 3.0.1 | Now |
|---|---|
| `Range` | `AmountRange` |
| `Send` | `WalletFetch` |
| `minorUnitsOf` | `decimalsOf` |
| `minorScaleOf` | `minorUnitsPerMajor` |
| `expiresAt` of an invoice | `expiresAtSecs` |
| `issuedAt` of an invoice | `issuedAtSecs` |

- **Breaking.** `NoWalletAvailableError` is a plain error and no longer a `ProblemError`, so it has no
  `status`, `type`, `title` or `detail`, and its constructor takes only `wallets`. Its name and its
  `wallets` are as they were.
- **Breaking.** Node 22.12 is the oldest supported, the oldest one the tests run on.
- **Breaking.** The package ships ES modules only. `require("thunder-bridge")` still works, because
  every supported Node loads an ES module that way, though 22.12 prints a warning that it is
  experimental. In a CommonJS file TypeScript refuses the import under `module: node16` and `node18`,
  and under `nodenext` before 5.8.
- **Breaking.** A `WalletFetch` of your own gets no `method` and no `body` in `sent`, and `accept`
  is the only header there. Every request to a wallet is a GET.
- `structured-headers` and `@noble/ciphers` are no longer installed with the package.

### Fixed

- A wallet that answers `null`, or sends a number or an object as its `callback` or `pr`, is refused
  as `unreachable`, and `invoiceFrom` asks the next address on the list. It used to throw a
  `TypeError` and stop there.

## 3.0.2

### Changed

- Nothing in the client, which keeps its number in step with the gateway. The
  gateway image upgrades its Debian packages when it is built and drops the npm it
  never runs, which clears every critical and high finding in the 3.0.1 image. It
  stays on Node 26.8.1, because 26.11.1 and 26.12.1 fail the peer redial test in
  `src/cluster.test.ts`.

## 3.0.1

### Fixed

- A browser bundler builds a page that imports `thunder-bridge`. The built client
  imported `net`, `dns/promises` and `timers/promises` with the `node:` prefix
  stripped, so Turbopack and webpack failed to resolve them in a client component, as
  they had since 2.2.0. Those imports keep their prefix now and carry
  `webpackIgnore`, because only `invoiceFrom` and the verify endpoints reach them, on
  a server.
- The README says that `invoiceFrom`, `serve.lightningVerify` and `rails.lightning`
  without `gatewayMints` need Node: Deno's `node:https` cannot pin a connection to the
  address the guard checked.

## 3.0.0

### Changed

- **Breaking.** Every rail is verified through an endpoint of yours by default.
  `rails.lightning` and `serve.lnurlPay` take `verifyThrough: { endpoint, secret }`,
  resolve the invoice on your server and hand the gateway only a hash and a URL of
  yours, with the wallet's own URL sealed inside for your `serve.lightningVerify`. The
  gateway mints and polls the wallet itself only when you say `gatewayMints: true`,
  which is for a client with no server of its own. Naming neither, or both, fails
  when the rail or endpoint is built, and TypeScript refuses it before that.
- `rails.nwc` takes the same `VerifyThrough` type it always had in shape.
- **Breaking.** Requests and deliveries are signed as RFC 9421 HTTP message
  signatures with Ed25519, in `Signature-Input` and `Signature`, over an RFC 9530
  `Content-Digest`. A client signs with `tag="thunder-bridge-client"` and its key as
  `keyid`, the gateway with `tag="thunder-bridge-gateway"` and the key at
  `/webhook-key`. What each one covers is unchanged in substance, and the profile is
  spelled out at the top of the gateway's `openapi.yaml`, so a receiver in any language
  verifies a delivery with an RFC 9421 library.
- `invoiceFrom`, and so `rails.lightning` with `verifyThrough` and `serve.lnurlPay`,
  refuse an address whose LUD-06 metadata does not name it as its `text/identifier` or
  `text/email`, with `cannot-prove-delivery`, and try the next address on the list. It
  is the check `proveOrigin` already ran on a minted invoice, now run before an invoice
  is asked for. A gateway minting or quoting skips such an address the same way.

### Removed

- **Breaking.** `rails.blindLightning` and `BlindLightningRailConfig`. What they did
  is now what `rails.lightning` does with `verifyThrough`.
- **Breaking.** `blind` and `relayThrough` on `serve.lnurlPay`. Blind is the default
  now, and `relayThrough` is `verifyThrough`.
- **Breaking.** The names 2.2.0 deprecated: `carriesProof` (use `agreesWithItself`),
  `Proven` (use `SelfConsistent`), `serve.verify` (use `serve.lightningVerify`), and
  the free functions `nwcRail` and `nwcVerifyEndpoint` on `thunder-bridge/nwc` (use
  `gateway.rails.nwc` and `gateway.serve.nwcVerify`).
- **Breaking.** `serve.lightningVerify`, `serve.bankVerify` and `serve.nwcVerify` no
  longer open a verify URL sealed before 2.2.0, when blobs were not yet bound to their
  purpose. A watch registered by 2.1.x or earlier is answered as not ours once you
  upgrade, so upgrade after the last such watch has expired. Bank watches can run
  for days, so check the longest `expiresAt` you handed out before switching.
- **Breaking.** The headers of our own are gone from both directions:
  `x-client-key`, `x-signature`, `x-timestamp` and `x-nonce` on a request, and
  `x-signature`, `x-signature-v2` and `x-timestamp` on a delivery. A 3.0 gateway treats
  a request signed the 2.x way as unsigned, so its payments are named and read like
  anonymous ones and a gateway with `CLIENT_KEYS` refuses it, and a 3.0 client does not
  believe a 2.x gateway's deliveries. Move the gateway and every client to 3.0 together.

### Migrating from 2.x

A Lightning rail that let the gateway mint:

```ts
// 2.x
gateway.rails.lightning({ paidTo, amount });
// 3.0, the same behaviour, now asked for by name
gateway.rails.lightning({ paidTo, amount, gatewayMints: true });
// 3.0, the default: mount serve.lightningVerify at endpoint first
gateway.rails.lightning({ paidTo, amount, verifyThrough: { endpoint, secret } });
```

A blind rail:

```ts
// 2.x
gateway.rails.blindLightning({ paidTo, amount, relayThrough: { endpoint, secret } });
// 3.0
gateway.rails.lightning({ paidTo, amount, verifyThrough: { endpoint, secret } });
```

A Lightning address endpoint:

```ts
// 2.x
gateway.serve.lnurlPay({ paidTo, amount, secret });
gateway.serve.lnurlPay({ paidTo, amount, secret, blind: true, relayThrough });
// 3.0
gateway.serve.lnurlPay({ paidTo, amount, secret, gatewayMints: true });
gateway.serve.lnurlPay({ paidTo, amount, secret, verifyThrough: relayThrough });
```

The bank and NWC rails do not change.

## 2.2.1

### Added

- `fioStatement` says how often it can have anything new, thirty seconds divided by
  its tokens, as `freshEverySecs` on the statement it returns, and
  `serve.bankVerify` asks the gateway to poll that often unless `pollEverySecs` says
  otherwise. Three tokens of one account now mean a poll every ten seconds with
  nothing else to set. A `Statement` of your own may carry `freshEverySecs` too.
- `fioStatement({ token, iban })` refuses a read by a token that belongs to another
  account, rather than lending that account's credits to this one. Leaving `iban`
  out reads as before.

### Fixed

- The README said a bank rail's verify URL names the amount and the reference. Its
  query has been one sealed blob since 2.0, naming neither.

## 2.2.0

Every lie the client can catch a gateway in is now caught or named, and a signed
request, a webhook delivery and a sealed blob each prove only what they were made
for. A signed request and a webhook both change shape on the wire, so upgrade the
gateway to 2.2.0 before a client that signs requests or reads webhooks.

### Added

- `gateway.rails.nwc(config)` and `gateway.serve.nwcVerify(config)`, so the NWC rail
  and its verify endpoint sit beside every other rail and endpoint. The main entry
  now carries the NIP-47 code, about 18 KB more. `nwcConnection` and the wallet calls
  stay in `thunder-bridge/nwc`, and `NwcConnection`, `NwcRailConfig` and
  `NwcVerifyConfig` are exported from the main entry too.
- `gateway.serve.lightningVerify`, the name `serve.verify` should have had beside
  `bankVerify` and `nwcVerify`.
- `agreesWithItself` and `SelfConsistent<T>`, names for what `carriesProof` and
  `Proven<T>` always did: hold a report against itself and against nothing you hold.
- The README says which call checks what, from the hash you hold down to the
  report alone.

### Deprecated

- `carriesProof`, `Proven`, `serve.verify`, and `nwcRail` and `nwcVerifyEndpoint`
  from `thunder-bridge/nwc`. Each still works as before and goes in 3.0.

### Changed

- A signed request names the gateway it is sent to and carries a nonce in
  `x-nonce`, so a request captured on its way to one gateway proves nothing at
  another and is refused the second time. A gateway older than 2.2.0 does not read
  this signature, so upgrade the gateway before a client that signs.
- A webhook delivery and a challenge are checked against the URL they were sent to.
  The readers and `serve.webhook` want `x-signature-v2`, which a gateway signs over
  the origin and path of that URL as well as the timestamp and the body, so a
  delivery made for somebody else's endpoint proves nothing at yours. Behind a proxy
  that hands requests on under another host or scheme, pass the URL you registered
  as `url` to `serve.webhook` or in the readers' options. A gateway older than 2.2.0
  sends only `x-signature`, which is no longer accepted, so upgrade the gateway first.

### Fixed

- `serve.webhook` acts on each settlement once for as long as a delivery of it
  could still be believed, twice the signature tolerance. A captured delivery
  replayed inside that window, a gateway retry landing in it, and a second delivery
  arriving while the first is still being handled are answered `200` without
  calling `onSettled`, `onUnproven` or `onPayment` again. A callback that throws is
  forgotten, so the gateway's retry reaches it. The memory is per mounted handler,
  so a retry after the window or on another instance still calls you again.
- `Gateways.settled` names a gateway caught lying through `onCaught(baseUrl, cheat)`
  instead of dropping it, and goes on waiting at the others, because one gateway
  that lies is what watching at several is for.
- `firstSettled` no longer trades a detected cheat for a win. A leg the gateway is
  caught lying about, before any leg is paid, ends the wait with its
  `GatewayCheatError` instead of being counted as a leg that lost.
- The relay, bank and NWC verify endpoints each open only blobs sealed for their own
  purpose. Their blobs are sealed as `v3.` under a key derived for that purpose, so
  a gateway holding one endpoint's blob cannot hand it to another endpoint that
  shares the secret. A `v2.` blob sealed before this release still opens, so a watch
  already running keeps its answers until 3.0. `seal` and `unseal`, what a watcher
  uses, are unchanged.
- A trigger's callback signature carries its own label, so no other HMAC the same
  secret makes can stand in for it. A callback a trigger signed before the upgrade
  is refused, which a wallet only meets when it scanned in the minute of the
  deploy.

## 2.1.1

The first 2.x on npm. 2.0.0 and 2.1.0 were tagged with the gateway and never
published, so everything since 1.5.0 is listed here.

A bank transfer answers over a socket, and a watch stops naming the order. The
gateway learned one new subject and one new address shape and kept everything else,
so a 1.5.0 client talks to a 2.0.0 gateway unchanged. The bank rail did not: its
verify query and its preimage both changed, and an in-flight transfer raised by
1.5.0 cannot be settled by a 2.1.1 endpoint.

### Added

- `bankAgent(config)`: one socket this device holds open, answering what the gateway
  asks about this caller's own transfers off a `Statement` it chooses by payment
  hash. A till behind NAT, a browser tab or a phone settles a transfer without
  hosting anything, and the preimage is derived on the device from a secret that
  never leaves it.
- `answerBy: "agent"` on `bankTransfer`, which hands the gateway this caller's name
  instead of a URL to fetch. `verifyUrl` is optional under it, because nothing is
  polled.
- `gateway.attend(options)`: the socket underneath `bankAgent`, for answering
  anything else the gateway can ask a caller about. It trades a signature for a one
  minute ticket, because no browser socket can carry a header.
- `BankOrder`, `BankAgentConfig` and `AttendOptions` are exported, so a caller that
  wraps any of the three can name what it passes.

### Changed

- `payment`, `settled`, `firstSettled` and `Gateways.settled` take the payment you
  hold, a `Held` of `{ id, paymentHash }`, rather than its id. Every `Payment` is
  one, a `Leg` now carries its `paymentHash` so it is one too, and a caller reading
  back after a restart passes the two fields it stored. An answer naming another
  payment or another hash, or claiming paid with a preimage that does not hash to
  the one held, throws `GatewayCheatError` with `hash_mismatch` or
  `preimage_mismatch`, so a gateway can no longer mark an order paid with a pair it
  invented.
- The `verify` option is gone. Every mint is proved against the recipient's own
  server and every settlement against the hash the caller holds, and a recipient
  that cannot be reached throws `UnverifiedRecipientError` before any invoice is
  handed back.
- `payments()` leaves out an entry reported paid without a preimage that proves it,
  `watch` refuses a gateway that echoes the watch under another hash, and
  `bankTransfer` returns the hash it derived rather than the one the gateway echoed.
- `mint` refuses an invoice issued more than five minutes before it asked, one the
  recipient already reports settled, and one whose payment hash it already handed
  to another order that is still payable, with `invoice_stale`, `invoice_settled`
  and `invoice_reused`. A retry under the same `idempotencyKey` is the same order.
  `proveOrigin` takes the moment it was asked as an optional third argument, and
  `Invoice` carries the `issuedAt` its timestamp says.
- The origin proof needs the recipient's metadata to name the address as its
  `text/identifier` or `text/email`, as LUD-16 requires, and throws
  `UnverifiedRecipientError` when it names nobody. It no longer follows a redirect
  off the recipient's origin, and it reads at most 256 KiB of any answer.
- A blob sealed for a payment opens only beside that payment's hash. `seal` and
  `unseal` take the hash as a third argument, the rails seal what the watcher
  needs themselves once the hash exists, so `sealed` on `bankTransfer`, the bank,
  blind Lightning and NWC rails is `{ secret, data }` rather than a blob sealed
  beforehand, and a watcher opens a frame's blob with `unseal(secret, sealed,
  payment.paymentHash)`. A gateway that moves one order's blob next to another
  payment, or next to a pair it made up, hands the watcher nothing it can open.
- `readSettlement`, `readPayment` and `serve.webhook` treat a signed delivery that
  claims paid without proving it the way they treat a bad signature, so
  `onUnproven` now hears only about expiries.
- The bank verify query is one sealed blob. `ref`, `minor`, `cc` and `sig` are gone
  and `q` carries all four encrypted under the rail secret, so a watch tells the
  gateway neither the amount, the reference nor the account. Being able to write a
  blob that opens is the proof `sig` used to give, so nothing checks a signature any
  more.
- `BankVerifyConfig` takes the `iban` it answers for, and that account is inside the
  HMAC the preimage comes from. Two accounts under one secret used to answer each
  other's questions, because the account was in the QR and nowhere else. An endpoint
  now refuses a question sealed for another account.
- `bankTransfer` and `bankVerifyEndpoint` refuse a secret under 32 characters, and
  they refuse it at the mount and before the network rather than on the request that
  needed a key.
- An account is spelled one way wherever the rail reads one, so `CZ65 0800 ...` and
  `cz6508000000...` are the same account in the QR, in the proof and in the endpoint
  config.
- Every sealed blob is padded before it is encrypted, and `seal` writes `v2.` where
  it wrote `v1.`. A bank verify query is one length for every order, so the size of
  `q` no longer gives away how many digits the amount has, and anything else sealed
  reveals only whether it is up to 256 bytes, up to 1024 or up to 3000. A `v1.` blob
  still opens, but 1.5.0 cannot open a `v2.` one, so upgrade whatever opens a blob
  before whatever seals it.
- `bankTransfer` refuses a reference over 60 characters, which is all a QR payment's
  message carries, and an amount past `Number.MAX_SAFE_INTEGER`. Those two bounds are
  what let the verify query be one length.

### Fixed

- `serve.lnurlPay` served whatever address the gateway quoted, so a gateway could
  name its own and be paid by everyone scanning the QR. `gateway.quote` now throws
  `GatewayCheatError` with `address_not_requested` for an address that is not on
  `paidTo`, and a signed callback for an address the trigger no longer lists is
  refused. A `blind` trigger quotes the list itself, so the gateway learns neither
  the addresses nor the amount at payRequest, and one with minting off still
  serves it.
- A client given a `secret` trades for a socket ticket before every `follow` and
  `waitFor`, as one given a `token` already did. A gateway keeping `CLIENT_KEYS`
  now opens no socket without a ticket, and the trigger secret stops travelling in
  a socket URL whenever the client signs.
- A bank verify endpoint found a reference anywhere inside what the payer wrote,
  so reference `7` settled on `ORD-17`, and one transfer naming two orders at the
  same price settled both. The reference is now looked for as a whole word, and a
  credit that also names another reference shaped like it, such as a second order
  number, pays neither.
- A bank transfer's preimage is made from its `expiresAt` too, so a second order
  under the same reference and amount is a different payment rather than one the
  gateway already holds a preimage for. `BankOrder` takes the `expiresAt` its
  transfer was raised with.

## 1.5.0

One gateway to start from. Seventy-two callable exports became twenty-one on the main
import, because everything that took the gateway as a config field is now a method on
it, and `requestPayment` does in one call what every caller was doing in four.

### Added

- `gateway.requestPayment(asked)`: mints the invoice, proves it against the
  recipient's own domain, draws the QR and hands back a `PaymentRequest` with `qr`,
  `bolt11`, `paid()`, `onPaid()` and `prove()`. One call and two names for the whole
  checkout.
- `sats`, `msat` and `fiat`: an amount is `sats(21)` or `fiat("4.99", "USD")` rather
  than a bare millisatoshi integer. The type is branded, so `21` does not compile
  where a price is wanted and cannot quietly mean twenty-one thousandths of a
  satoshi. A fiat price is converted when the invoice is minted, off the median of
  four venues unless you pass a `rate` of your own, and a decimal string is read
  digit by digit rather than through a float.
- `AmountError` with a `code`, so a refused price is something a caller can branch
  on rather than a message to match: `not-whole-satoshi`, `not-whole-millisatoshi`,
  `not-a-decimal`, `too-precise`, `unknown-currency`. `AmountError.is(error)` is the
  check to use: every entry point bundles its own copy of the class, so `instanceof`
  holds within one import and that static holds across all of them.
- `Range` on the trigger config, and `wrapFeeCeiling` returns `Msat` rather than a
  bare number, so the unit is in the type where every other amount carries it.
- `PaymentRequestInit` is exported, so the parameter type of `requestPayment` can be
  named by a caller
  wrapping it. It appeared only inside the signature before.
- `Msat`, `Provable`, `Proven` and `AmountFault` are exported, so a consumer that
  wraps a price constructor or a proof check can name what it returns.
- Every one of the gateway's eleven problem types is a static on `ProblemError`, so
  no caller copies a urn out of the readme.
- `Proven<Settlement>` is what `serve.webhook` hands `onSettled`, so the preimage is
  a `string` there rather than something to coerce. `carriesProof` is the type guard
  that narrows it.
- `WatchedPayment`, and `Payment` is now `MintedPayment | WatchedPayment`. Checking
  `kind` is what makes the address, the amount and the invoice non-null, so nothing
  needs an assertion to read one. The gateway writes those three together or writes
  none of them, and the decoder refuses a record carrying some of the three.
- `to` takes one address as a string, so the common case is no longer a list of one.
- `gateway.serve.webhook(handlers)`: the whole webhook route. It answers the
  challenge, reads the gateway's published key itself, checks the signature, and
  calls `onSettled` only for a delivery whose preimage hashes to the payment hash it
  names. An unproven one gets a `202` unless `onUnproven` asks for it.
- `gateway.serve.*` and `gateway.rails.*`: every endpoint factory and every rail,
  with the `gateway` field gone from five config types.
- `relayThrough` on `TriggerConfig`, so a blind LNURL endpoint can be watched by a
  gateway that enforces its verify challenge. Blind minting could not be, before.
- A `{ least, most }` range on `TriggerConfig.amount`, so the payer chooses inside
  it and a printed QR is a tip jar rather than a fixed price. The callback signs
  both ends and refuses anything outside them, and one amount still pins the price.
- `thunder-bridge/qr`, `/price`, `/bank` and `/nwc`, so a checkout page downloads
  neither the exchange venues nor the nostr crypto.
- [docs/api.md](../docs/api.md), generated from the TSDoc on every export and
  checked in CI, which is why this changelog no longer lists signatures.

### Changed

| 1.4.2 | 1.5.0 |
|---|---|
| `createPayment(params, options)` | `mint(charge, options)` |
| `createQuote(params)` | `quote(charge)` |
| `watchPayment(params)` | `watch(handover)` |
| `getPayment(id)`, `getWatched(id)` | `payment(id)` |
| `listPayments(limit)` | `payments(limit)` |
| `waitForPayment(id)`, `waitForWatched(id)` | `settled(id)` |
| `firstToSettle(ids)` | `firstSettled(ids)` |
| `followTrigger(secret, options)` | `follow(secret, options)` |
| `createSocketTicket({ trigger, replay })` | `ticket(trigger, { replay })` |
| `lnurlPayEndpoint({ gateway, ... })` | `gateway.serve.lnurlPay({ ... })` |
| `watchTicketEndpoint`, `publicWatchTicketEndpoint` | `gateway.serve.watchTicket`, `gateway.serve.publicWatchTicket` |
| `lightningVerifyEndpoint`, `bankVerifyEndpoint` | `gateway.serve.verify`, `gateway.serve.bankVerify` |
| `relayedVerifyUrl` | `gateway.serve.verifyUrl` |
| `lightningRail`, `blindLightningRail`, `bankRail` | `gateway.rails.lightning`, `gateway.rails.blindLightning`, `gateway.rails.bank` |
| `bankTransfer({ gateway, ... })` | `gateway.rails.transfer({ ... })` |
| `nwcRail({ gateway, ... })` | `nwcRail(gateway, { ... })`, from `thunder-bridge/nwc` |
| `parseWebhookRequest`, `parseWatchedWebhookRequest` | `gateway.serve.readPayment` |
| `parseSettlementRequest` | `gateway.serve.readSettlement` |
| `answerWebhookChallengeRequest` | `gateway.serve.answerWebhookChallenge` |
| `isProvablyPaid`, `isProvablySettled` | `carriesProof` |
| `isProblemType(problem, TYPE)` | `ProblemError.is(problem, ProblemError.TYPE)` |
| `TriggerEvent` | `Payment`, now a union discriminated on `kind` |
| `isPrivate` | `hasToken`, because it reports what you configured and not what the gateway does. `refusesStrangers()` is the one that asks the gateway, and the one to guard with |
| `to` on a charge, a trigger and a rail | `paidTo`, because a bare `to` does not say which way the money goes, and this field names who receives it |
| `SellOrder` | `PaymentRequestInit`, leaving `Order` to mean the shop's own order alone |
| `lnurlToSvg`, `lnurlToDataUrl` | `lnurlEndpointToSvg`, `lnurlEndpointToDataUrl`, because they take the URL you mounted and do the bech32 themselves. Under the old names `lnurlToSvg(toLnurl(url))` read as the obvious composition and threw |
| `PaymentKind` | gone, the union's own literals say it |
| `sale.settled()`, `sale.onSettled()` | `paid()` and `onPaid()` on the `PaymentRequest`, returning `MintedPayment`, since a request that expired was never paid |
| `serve.verifyUrl`, `serve.answerVerifyChallenge` | `relayedVerifyUrl`, `answerVerifyChallenge` at the root, because neither is a handler you mount |
| `CreatePaymentParams`, `CreateQuoteParams` | `Charge`, and `Priced` where a proof compares |
| `WatchPaymentParams` | `Handover` |
| `amountMsat: number` on every rail and trigger | `amount: Amount` |
| `relayVerifyThrough` | `relayThrough` |

- `Payment` is one shape for both sorts. `kind` says whether the gateway minted it or
  was handed it, and `lnAddress`, `amountMsat` and `bolt11` are null where it was told
  nothing. `mint` returns `MintedPayment`, where none of the three is null.
- `settled(id)` resolves on an expiry as well as on a payment, because both end the
  wait. `paid()` on a `PaymentRequest` rejects on one, because it asks the narrower
  question.
- `proveOrigin` and `proveSettlement` take `Priced`, the charge with its price
  settled, so a fiat price asked twice cannot make the proof compare against a number
  nobody used.
- A rail with no `amount` prices the order itself, converting `amountMinor` and
  `currency` at the rate.

### Removed

- `thunder-bridge/server`. Its exports are on the gateway, or on `/nwc`.
- The raw-body halves of every webhook reader, and `verifyWebhookSignature` with
  them. Every runtime this targets has `Request`, so the readers take one.
- `isProblemType` and the four `urn:` constants as top-level exports. They are
  statics on `ProblemError`, and every type with a class of its own is an
  `instanceof` away.

## 1.3.0

A page that opens the trigger's socket a day later still sees the last payments, because
the place that mints them can ask the gateway to keep some.

### Added

- `replay` on `lnurlPayEndpoint`, on `createPayment`'s options, on `watchPayment`, on
  `bankTransfer` and on every rail: how many of the trigger's newest settlements the
  gateway keeps replayable past the hour it otherwise forgets them in. Needs the trigger,
  and the operator's `MAX_REPLAY` is the ceiling, so a number above it is refused at mint.
- `replay` on `followTrigger`: how many settlements to ask for on connect, ten when
  absent. It rides in the ticket request body or the socket query string, and the
  gateway hands back what it still holds. Needs a gateway at 1.3.0 or later.

## 1.2.0

A recipient with no LUD-21 address anywhere is watchable now, because their own node
answers over NIP-47 instead of a provider answering for them.

### Added

- `nwcRail` and `nwcVerifyEndpoint` on `thunder-bridge/server`, with `nwcConnection`,
  `nwcInvoice`, `nwcSettlement`, `nwcHoldInvoice`, `nwcPay` and `askWallet` beside
  them. Your wallet mints over NIP-47 and an endpoint of yours answers the LUD-21
  shape out of `lookup_invoice`, so the gateway is handed a URL of yours and learns
  neither the connection string, the relay, nor which wallet is behind it. The payment
  hash is sealed into that URL the way `relayedVerifyUrl` seals a wallet's, which is
  what stops a stranger driving your wallet through your own handler.

  Every answer is refused unless the wallet's own key signed it, and the NIP-44 half is
  checked against the specification's own vectors rather than against a round trip with
  ourselves: 35 conversation keys, 32 message-key sets, 24 padding lengths and every
  case the vectors call invalid.

  `askTimeoutMs` is one deadline over the whole connection rather than one per relay,
  ten seconds by default, because a gateway abandons a poll after fifteen and a
  connection listing several relays has to answer inside that.

  Take the connection string scoped. This needs `make_invoice` and `lookup_invoice`
  and nothing else, never `pay_invoice`.

- `proveWrapped` and `wrapFeeCeiling` on the main entry, for a payer handed an invoice
  by an operator fronting the liquidity on a hold invoice. It refuses a wrap on another
  payment hash, one that cannot cover what the recipient asked, one charging over the
  allowance, and one that outlives the invoice it has to forward to. Two invoices
  compared and nothing asked of anybody, so it runs in a browser. `WrapRefusedError`
  names which of the four failed.

  The allowance is a ceiling you set, one percent with a floor of one satoshi by
  default, rather than a fee an operator names per payment. What it cannot cover is an
  operator that accepts and stalls to the HTLC timeout: the money comes back, and it
  was locked meanwhile.

### Changed

- A watch may run to thirty days, up from three. A wallet writing a thirty day invoice
  was refused outright, which is the wrong answer to an invoice that is merely long.
  Needs a gateway at 1.2.0 or later.

- `@noble/ciphers`, `@noble/curves` and `@noble/hashes` are runtime dependencies now,
  reached only from `thunder-bridge/server`. The main entry still carries no Node
  built-in and none of this, measured on the built bundle rather than read off the
  source.

## 1.1.0

`invoiceFrom`, so a client told to mint for itself has something to mint with.

### Added

- `invoiceFrom(lnAddresses, amountMsat)` on `thunder-bridge/server`. 1.0.0 tells a
  client to mint its own invoice and exported no way to do it: `blindLightningRail` was
  the only door and it hands back neither the payment hash nor the verify URL, so a
  client could not then prove the invoice came from the address it asked for. It was
  already there privately. Server side, because it resolves hostnames and refuses a
  private one, and it throws `NoWalletAvailableError` when no address on the list will
  serve.

Numbered 1.1.0 rather than the 1.0.1 the commit names, because an added export is a
minor. Nothing was ever published as 1.0.1.

## 1.0.0

A caller proves who it is by signing, and a payment belongs to the key that made it.
Every client changes.

### Removed

- `webhookSecret`, everywhere it appeared: `createPayment`, `watchPayment`, `bankRail`,
  `lightningRail`, `blindLightningRail` and `bankTransfer`. A gateway holding your
  secret was the one thing it held that it never needed, so a delivery is signed by its
  own cluster key and nothing else. Read that key from `/webhook-key`.

- The shared-secret form of `WebhookCredential`, which is now `{ publicKey: string }`
  alone. Every `verifyWebhookSignature`, `parseWebhook` and `parseWebhookRequest` call
  takes the object.

### Added

- `secret` on `ThunderBridge`, your caller key, which makes every call speak as you. A
  payment belongs to the key that made it, so one instance serving several clients
  gives each of them their own view of the worklist.

- `nameFor(paymentHash)`, what a payment is called, worked out before any gateway has
  heard of it and the same at all of them. `id_not_mine` joins `GatewayCheatCode` for a
  gateway answering with a payment that was made by another key.

- `Gateways`, one payment watched at several gateways, which is what makes any one of
  them replaceable. `onRefused` says which would not take it.

- `parseSettlement`, `parseSettlementRequest` and `isProvablySettled`, with the
  `Settlement` type. A delivery carries less now, so what it does carry is checked for
  the only property that matters: it says paid and it holds a preimage that hashes to
  the payment hash the delivery itself names.

### Changed

- `createPayment` is refused by an instance that does not mint, and not minting is the
  default. Minting is the one path that hands the operator the address and the amount,
  so an operator turns it on deliberately. Mint with `invoiceFrom` from 1.1.0 and
  register through `watchPayment`, or ask the operator for `MINTING=1` and accept that
  they see both.

Needs a gateway at 1.0.0 or later.

## 0.8.10

A hostname that resolves to nothing stopped being waved through the outbound guard.

### Fixed

- Every outbound hop refused a private address and let an unresolvable name past, so a
  name nobody answers reached the fetch rather than being refused. A host whose
  publicness cannot be shown is not reached, which is the deliberate posture and now
  the actual behaviour. It reaches everything on the server entry that resolves an
  address, `blindLightningRail` and `lightningVerifyEndpoint` among them.

The guard hands the addresses it verified to the transport, and pinning the connection
to them is the gateway's own transport rather than this package's. A record that flips
between the check and the connection is still not caught here.

## 0.8.9

A verify URL the caller named has to agree before a gateway will poll it.

### Added

- `answerVerifyChallenge` and `answerVerifyChallengeRequest`, the nonce echo a verify
  endpoint of yours answers before the gateway accepts the watch. It is the same shape
  a webhook already answers, and it proves consent rather than identity: the point is
  that the polling leaves from a host that agreed to receive it.

  A gateway at 0.9.0 or later refuses a watch whose verify URL will not answer, so an
  endpoint of your own served by an earlier client is refused by one.
  `bankVerifyEndpoint` and `lightningVerifyEndpoint` answer it for you, and a rail
  where the gateway mints is untouched because the gateway found that URL itself.

### Fixed

- An address could smuggle a path of its own into the well-known URL, so whoever named
  the address chose what got fetched. The name and the domain are taken apart and
  rebuilt rather than pasted.

## 0.8.8

A verify endpoint of your own for Lightning, so the gateway polls you and never the
wallet.

### Added

- `lightningVerifyEndpoint` and `relayedVerifyUrl` on `thunder-bridge/server`, with
  `LightningVerifyConfig` and `Relayed`. The gateway is handed a URL of yours with the
  wallet's sealed inside it, so the wallet's rate limit lands on your host instead of
  on an instance shared with other clients. It costs a server that stays up and one
  extra round trip.

- `pollEverySecs` on `bankVerifyEndpoint`, sent as `Cache-Control: max-age`, thirty by
  default and clamped to an hour. The pace is the endpoint's to name rather than the
  gateway's to guess, and a statement that moves once an hour should say so.

Nothing was published as 0.8.7, and `pollEverySecs` arrived under that number.

## 0.8.6

A webhook proves it wants the traffic, and is then retried for as long as its payment
lives.

### Added

- `answerWebhookChallenge` and `answerWebhookChallengeRequest`. A handler tries this
  first and parses second, because the challenge arrives on the same path a delivery
  does and returns `null` when this one was not a challenge.

- `WebhookCredential`, so a delivery can be checked against the gateway's own public
  key from `/webhook-key` instead of a secret you registered with it. `PaymentKind`
  came with it, `minted` or `watched`, saying whether the gateway resolved the address
  itself or was handed an invoice to watch.

Nothing was published as 0.8.5, and both of those arrived under that number.

## 0.8.4

A bank transfer can now be told to a server. Until this release the only way to hear
about one was to hold a socket open or to keep asking.

### Added

- `webhookUrl` and `webhookSecret` on `bankRail`, `blindLightningRail` and
  `bankTransfer`, and on `watchPayment` underneath them. A watched payment could
  never carry a webhook, only a minted one could, so the bank rail had no
  server-to-server path at all and `lightningRail` was the odd one out for having
  one. Delivery, signing and the retry ladder are the same outbox a minted payment
  uses, and re-registering with a different hook adds it rather than replacing it,
  because webhooks on a payment are a set every instance unions.

  Needs a gateway at 0.2.0 or later. An older one ignores the field and delivers
  nothing, which looks exactly like not asking, so check what you are pointed at.

- `parseWatchedWebhook` and `parseWatchedWebhookRequest`, because the body a watched
  payment sends is not the body a minted one sends. It carries no address, no amount
  and no invoice, so `parseWebhook` returns `null` for it, which reads exactly like a
  bad signature and is the first thing anyone wiring the bank rail would hit. Measured
  against a real delivery from a real gateway, not a fixture: the signature verified
  and the parse still failed.

  The pair mirrors the existing one and returns a `TriggerEvent`, the same shape
  `getWatched` and `followTrigger` hand back. Give each rail its own webhook path and
  each path knows which of the two it wants.

## 0.8.3

0.8.2 could not be loaded in a browser at all. Anything server-only now lives behind
`thunder-bridge/server`, so the main entry carries no Node built-in.

### Fixed

- The package pulled `node:dns/promises` and `node:timers/promises` into whatever
  imported it, so a bundler building for a browser failed to resolve them and the
  import took the page down with it. Only `resolvesNothingPrivate` ever wanted them,
  the SSRF guard on every outbound hop, and it now asks for them when it runs rather
  than when the module loads. The guard itself is unchanged: it still resolves the name
  and refuses a private address, and a missing built-in would throw rather than wave a
  hop through.
- The build no longer splits its output. A shared chunk put the server half back into
  the browser half's import graph, which defeated the split above.

### Changed

- `lnurlPayEndpoint` and `blindLightningRail` moved to `thunder-bridge/server`, with
  `Minted`, `TriggerConfig` and `BlindLightningRailConfig`. Both resolve a Lightning
  address themselves, which needs the name lookup a browser cannot do, so neither had
  any business on an entry a browser reads. Everything else stayed where it was,
  `bankRail` and `fioStatement` included, because they hold a secret rather than a
  resolver and never reached the lookup.

## 0.8.2

Every payment method now answers one type, and the retired problem-type namespace is
gone. Breaking for a client that talks to an instance still emitting it.

### Added

- `Rail`, one type every payment method satisfies: `(order: Order) => Promise<Leg>`.
  Everything that differs between rails is bound when the rail is built, so the only
  thing passed per sale is which sale it is. `bankRail`, `lightningRail` and
  `blindLightningRail` are the three that ship, and a `Leg` reads the same whichever
  one made it, so `firstToSettle` takes a mixed list without knowing what is in it.
- `qrToSvg` and `qrToDataUrl` render any rail's `Leg.qr`. A rail states its own QR
  payload, a BOLT11 invoice under the `LIGHTNING` scheme or a Short Payment Descriptor
  as it stands, so nothing has to ask which rail it is looking at. The three
  format-named pairs stay for anyone calling them directly.
- `lightningRail` sends no idempotency key unless asked. A key stable across re-offers
  is one the gateway can join against the bank leg's reference, so it is opt in.

### Removed

- `isProblemType` no longer accepts `urn:problem-type:thunder-bridge-direct:`. It
  reads the current namespace only, so a document carrying the retired spelling now
  arrives as a plain `ProblemError` instead of the class its type names. 0.8.1 read
  both to carry callers across the rename, and that transition is over: nothing this
  house runs emits the old spelling any more.

### Fixed

- `bankTransfer` asked the wrong side whether a gateway was private. `isPrivate` reports
  whether *you* configured a token, so a made-up token against a public instance read as
  private and the rail registered happily, handing that operator the amount and the
  reference off every verify URL. It now asks the gateway itself through the new
  `refusesStrangers()`, one unauthenticated read a private instance has to refuse, asked
  once per client and remembered. Anything but a refusal counts as open, so an
  unreachable gateway fails closed. `isPrivate` stays, it just no longer guards the rail.
- A trigger secret shorter than 16 characters is now refused wherever one is given.
  Following a trigger is an unauthenticated WebSocket the gateway does not rate limit,
  and the socket opening is itself the confirmation, so a short secret was brute
  forceable online. Every stream carries preimages, so guessing one is worth real money.
- The `trigger` doc comment claimed only its sha256 ever reaches the gateway. That is
  true of registering, and false of following: `followTrigger` puts the secret itself in
  the socket URL, because the gateway hashes what it is handed to find the stream. The
  ledger still stores only the hash, so a stolen database cannot subscribe, but the
  operator of a gateway you do not own learns the secret the first time you connect.
- `fioStatement` read `Credit.bookedAt` as unix milliseconds and got `0` for every
  credit. Fio books a day and a UTC offset, `2026-07-15+0200`, which is neither a
  number nor something `Date.parse` takes. Found against a real account, on a response
  the tests had never been shaped like. Settlement was never affected, because
  `bankVerifyEndpoint` matches on amount, currency and reference and never reads the
  booking day, so this corrupted a field a caller could read rather than a proof.


## 0.8.1

A second rail, and the project dropped `direct` from its name. Two identifiers moved
with the rename, everything else here is additive.

### Added

- `bankTransfer(params)` puts a bank transfer on the same footing as a Lightning
  payment. It derives a preimage from an HMAC over the reference, the amount and
  the currency, registers the watch, and returns the watched id with the Short
  Payment Descriptor a Czech QR platba carries. The gateway needed no change,
  because from where it stands this is a hash and a URL to poll.
- That gateway has to be one of your own. A blind Lightning watch hands over a
  hash and a wallet's opaque URL, while this hands over a URL naming the amount
  and the reference, so whoever runs the gateway could read your order book off
  the watches. `bankTransfer` therefore throws unless the gateway carries a token,
  and `allowPublicGateway` is the way to say the order book is not worth hiding.
- `gateway.isPrivate` says whether a token was given, which is what makes an
  instance yours, and what the refusal above reads.
- `bankTransfer` takes `trigger` and `sealed` and passes both to the watch, so a
  bank leg and a Lightning leg of the same order arrive on one `followTrigger`
  socket, with `sealed` saying which order each belongs to.
- `gateway.getWatched(id)` and `gateway.waitForWatched(id, options?)` read and
  follow a payment the gateway only watches. Such a payment carries no address,
  amount or invoice, because the gateway was told none of them, so `getPayment` and
  `waitForPayment` refuse it and say which method to use instead of answering
  nonsense.
- `gateway.firstToSettle(ids, options?)` waits on several payments, keeps the first
  that is really paid and stops waiting on the losers, which closes their sockets.
  That is how one order is offered on two rails. It is not a race: an expired leg is
  a loser, so a Lightning invoice timing out after an hour does not cancel the
  transfer still coming, and `null` means every leg ended unpaid.
- `bankVerifyEndpoint(config)` is the Fetch handler the gateway then polls. It
  answers the LUD-21 shape from your own bank statement, stores nothing, and
  refuses a query it did not sign, which is what stops it answering "did anyone
  send you this amount with this note" to whoever asks.
- `Statement` is the plugin seam, one function from a timestamp to the credits
  after it, so another bank is another function of that shape.
- `fioStatement(config)` is the first one, reading your own Fio account. A read
  only token is the whole configuration, because a Fio token belongs to one
  account and the "Sledování účtu" right cannot pay anyone. Fio allows one read
  per token every 30 seconds and the gateway polls faster, so the last answer is
  held for `minIntervalSecs` instead of earning a `409`.
- `token` also takes a list. Fio's window is per token, so five tokens on one
  account is a read every six seconds. They are used strictly in turn, always the
  one unused longest, no token is asked twice inside its own window, and a token
  listed twice counts once.
- One read answers every open order, because Fio returns the whole account for the
  period and the cache lives on the statement rather than on a payment. Five
  transfers cost one request.
- `spdToSvg(spd, options?)` and `spdToDataUrl(spd, options?)` render the transfer's
  QR, next to the ones for an invoice and a lightning address.
- `medianOf(tickers?, options?)` prices a bitcoin in the minor units of any
  currency, defaulting to four venues that hold a MiCA CASP authorisation,
  `coinbase()`, `kraken()`, `bitstamp()` and `coinmate()`. It takes the middle
  answer, skips a venue that does not quote the currency, refuses the lot when they
  disagree by more than `maxSpreadBps`, and holds an answer for a minute.
  `Ticker` is the seam, so your own source is a one line function.
- Every adapter proves it was given the pair it asked for. Bitstamp answers an
  unknown pair with a `200` and its whole ticker list starting at BTC/USD, which
  would have priced a bitcoin at 64,000 crowns, and Kraken puts its refusal in a
  `200` body.
- `msatFor(amountMinor, priceMinorPerBtc, options?)` turns a fiat price into what to
  ask for over Lightning, in BigInt so a large order stays exact, rounding up, with
  an optional `spreadBps` that defaults to none.
- `minorUnitsOf(currency)` and `minorScaleOf(currency)` read a currency's minor unit
  from ISO 4217 instead of assuming two digits, and throw for a code they do not
  know rather than guessing. That fixes the QR platba amount and the price reading
  for a yen, which has no decimals, and a dinar, which has three.
- `openapi.yaml` in this package now specifies both handlers you can mount, the
  LNURL-pay endpoint and the bank verify endpoint.

### Changed

- The problem type namespace is `urn:problem-type:thunder-bridge:` now that `direct`
  has left the project's name. A problem type is an identifier clients branch on, so
  `isProblemType` reads both spellings and the gateway emits only the new one, which
  means an updated client still types the errors of an instance that has not been
  redeployed.
- The sealing key's HKDF info string dropped `direct` with it, so a blob sealed by
  0.8.0 cannot be unsealed by 0.8.1. Nothing sealed exists yet, and this was the last
  moment that was true.

### Security

- What a bank preimage proves is what LUD-21 proves and no more: that the server
  holding the secret saw the money. It is the recipient's own word, made
  unforgeable by anyone else, and the gateway cannot produce it at all. Read the
  README before putting it in front of a payer who needs to distrust the
  recipient.


## 0.8.0

A total replacement of the 0.7.x package. Same name on npm, same author, nothing
else in common.

0.7.x talked to a custodial donation proxy. It asked a gateway to mint an
invoice, the donor paid the gateway, the gateway took custody and forwarded, and
most of the SDK existed to bound how much of that an operator could skim or
redirect. This one talks to a gateway that mints nothing and holds nothing. You post
a priority list of Lightning addresses and an amount, the gateway asks each
address's own LNURL-pay endpoint for a real invoice and returns the first one it
could get, and the payer pays the recipient's own invoice directly. There is no
gateway invoice and no custody window, so there is no skim to bound and no fee to
police.

Two questions are left, and each has one function. Is this invoice really the one
that address issued, for the amount you asked for: that is `proveOrigin`, and
`createPayment` runs it for you. Did the money actually arrive: that is
`proveSettlement`, which asks the recipient's own server. Both answer by talking
to the recipient, never by taking the gateway's word for anything.

Because the service is different, the objects are different. A donation had a
donor leg and a recipient leg, a forwarding mode, a fee, a backend strategy and a
retry history. A payment has one invoice, issued by the recipient, and a preimage
that either hashes to it or does not. The two do not map onto each other, so
there is no migration path and none is offered. If you still run the old gateway,
the 0.7.x client is no longer on npm; take it from the `archive/rust-gateway`
branch of `i-am-fatik/thunder-bridge` and vendor it.

The gateway's own wire follows the Open Payments 1.3.3 resource model, so it speaks
`incoming-payments`, snake_case properties, RFC 3339 timestamps, and an amount as
`{value, asset_code, asset_scale}` where the value is a string. None of that reaches
you. `Payment` and `CreatePaymentParams` stay camelCase with `amountMsat` as a number
and timestamps as unix seconds, because a TypeScript client spelling fields
`incoming_amount` would read wrong. The translation lives in one place and refuses an
amount in any other asset or scale rather than reading it as millisatoshi.

### Removed

- **The entire 0.7.x entry surface.** `ThunderBridge.createDonation`,
  `createDonationForInvoice`, `getDonation`, `waitForFulfillment`,
  `estimateFees`, and every donation type. Triggers, the flow where paying a
  hash fires a signal, are gone with `createTrigger` and its payment list; they
  have no counterpart here.
- **Proof of work.** The new gateway has no challenge endpoint and no puzzle for
  a client to solve, so `solvePow`, `verifyPow`, `getChallenge` and the retry
  dance around them are gone with the concept.
- **The `bolt12` subpath** and the optional `boltz-bolt12` peer dependency. The
  gateway speaks LNURL-pay to the recipient's own server, and an offer has no
  role in that path.
- **The `l402` subpath.** Paywalled HTTP was a use case for an invoice the SDK
  could mint on demand through a gateway. It is not one for an invoice that only
  the recipient's wallet can issue.
- **The `quote` subpath**, with the signed fee quotes, the fee ceiling, the
  gateway comparison and the P-256 quote verification. A gateway that never
  touches the money has no fee to quote and nothing to sign for.
- **The `edge` subpath and `createLnurlPayHandler`.** It existed to put the
  operator's own LNURL-pay endpoint in front of a custodial gateway so a printed
  QR could stay trustless. The recipient's own endpoint is now the only one in
  the path, so the wrapper has nothing to wrap.
- **The `lowlevel` subpath.** `verifyTrustless`, `classifyIdentity`,
  `resolveLnAddress`, `resolveInvoice`, `detectDestinationType`, the
  `isBolt11Invoice` / `isBolt12Offer` / `isLnAddress` detectors, the
  `bolt11PaymentHash` / `bolt11AmountMsat` / `bolt11Network` accessors,
  `encodeForQr`, and the `TrustlessStatus`, `IdentityOutcome`,
  `LnAddressResolution` and `ForwardingMode` types. Everything published is back
  on the package root, one export map entry.
- **The `thunder-bridge` CLI** (`verify`, `verify-donation`, `install-skill`) and
  the bundled Claude Code skill. Not shipped, no `bin`, no `skills` directory in
  the tarball.
- **The `allow` policy and its neighbours:** `autoVerify`,
  `allowUnverifiedRecipient`, `requireTrustless`, `maxDonorFeeSat`, `amountKind`
  and `recipientNodeId`. Each graded a risk (custody, fee overcharge, a shorted
  recipient, an unconfirmable identity) that this gateway is not in a position to
  take. What is left is one boolean, `verify`, on by default.
- **`@noble/secp256k1`.** 0.7.x recovered the payee node id from the invoice
  signature to catch a substituted recipient. LUD-06 plus LUD-21 pins the invoice
  to an individual account on the recipient's own server, which is a stronger
  claim than a node id (it separates two accounts on one shared custodial node)
  and needs no curve arithmetic, so the dependency went with the check.

A handful of names recur, and not one of them is the same function.
`invoiceToSvg`, `invoiceToDataUrl`, `parseWebhook`, `parseWebhookRequest`,
`verifyWebhookSignature`, `preimageMatchesHash`, `GatewayCheatError` and
`UnverifiedRecipientError` all take the new `Payment`, a new signature, or a new
set of codes. A 0.7.x call site does not compile against 0.8.0, which is the
intended outcome: a silent behavioural swap under a familiar name would be worse.

### Added

- **`ThunderBridge`, a client for the new API.** `new ThunderBridge(baseUrl, {
  verify? })`, then four methods. `createPayment({ lnAddresses, amountMsat,
  webhookUrl?, webhookSecret? })` posts the address list as a priority order, the
  gateway walks it and the rest is the fallback, and the result is a `Payment`
  carrying the recipient's `bolt11`, its `paymentHash`, the `verifyUrl` and the
  expiry. `getPayment(id)` returns `null` for an id the gateway never heard of
  instead of throwing, so a 404 is a value and not an exception.
  `waitForPayment(id, { signal?, tickets? })` follows the WebSocket the gateway
  pushes on, resolves the `Payment` once the status reaches `paid` or `expired`,
  and takes an `AbortSignal`, so `AbortSignal.timeout(ms)` is the whole timeout
  story. A dropped connection is not the end of it: the gateway sends the current
  state on connect, so a settlement during an outage arrives as the first frame of
  the next attempt, and reconnecting stops at the payment's own expiry, which the
  first frame already carried. Before any frame has arrived there is nothing to
  bound it, so a few tries decide it, which is what keeps a wrong id from becoming
  a loop. A 2xx answer whose body is not a JSON object raises `ProblemError`
  carrying the response status, not a bare `SyntaxError` from the parser.
- **`createQuote({ lnAddresses, amountMsat })`, the fourth method.** It asks which
  address would serve an amount and returns a `Quote` naming the winner, the
  wallet's `minMsat` and `maxMsat` range, and a `refusals` list saying why each
  address ahead of it was passed over. The callback is never called, so nothing is
  minted and the recipient's wallet is charged nothing. Do not read this as the
  0.7.x `quote` subpath returning under a new name: that one was a signed fee
  quote with a ceiling to hold a custodian to, and this one is a reachability
  probe whose `feeMsat` is always zero because there is no custodian left to
  overcharge. It is a probe and not a promise, since whether a wallet issues a
  provable invoice cannot be known without asking it for one and asking mints it,
  so an address that quotes cleanly can still be refused by `createPayment`.
- **`lnurlPayEndpoint(config)`, a whole LNURL-pay endpoint as one Fetch handler.**
  A static QR can point at your own domain rather than at a gateway, so swapping
  gateways never means reprinting anything. It holds no state and runs anywhere
  `Request` and `Response` do. `amountMsat` is a plain function called once per
  payRequest, published as `minSendable === maxSendable`, which is where a fiat
  peg or a time-of-day rule goes. The winner is quoted at payRequest and pinned
  into the signed callback URL, because LUD-06 binds the invoice to the metadata
  already served and a different address winning at callback time would make the
  payer's wallet refuse the invoice. Two consequences follow and neither is
  fixable: a pinned recipient that goes down has no fallback behind it, and the
  description the payer sees is always the recipient's, since only the
  recipient's wallet mints. Only the amount is yours.

  This is not the removed `edge` subpath returning under a new name. That one put
  an endpoint in front of a *custodial* gateway to make a printed QR trustless.
  This one wraps nothing of the sort: it exists to own the identity a QR points
  at, and to run pricing as code where no shared gateway ever could.
- **`followTrigger(secret, options)`, watching a place instead of a payment.**
  One static endpoint gets paid by many people, and an overlay, a
  microcontroller or a game server wants each payment as it lands. The gateway
  replays the recent settlements on connect and then streams the rest, and the
  client reconnects on its own because a trigger has no terminal state. Only the
  sha256 of the secret ever reaches the gateway. Keep it apart from the URL on
  the QR: anyone who can pay a trigger must not thereby be able to watch it.
- **`tickets: true` on `followTrigger` and on `waitForPayment`.** A socket URL is
  logged by the gateway, by proxies and by the browser, so a trigger secret in one
  ends up where it should not be. With this on, the client mints a short-lived
  single-subject ticket per connection and puts that in the URL while the secret
  travels in a POST body, which is not logged. That is the benefit exactly: not a
  stronger secret, a secret that stays out of logs. For a payment the id is still
  readable inside the ticket, so what it buys there is narrower: a URL out of a log
  stops opening anything after a minute. A fresh ticket is minted for every
  reconnect, and a mint that fails is reported and retried rather than ending the
  follow. Off by default, because for an ESP32 one hardcoded URL and a dumb
  reconnect loop beats a POST and a JSON parse before every connect.
- **`token`, and `listPayments()` behind it.** A gateway started with
  `GATEWAY_TOKEN` wants `Authorization: Bearer` on every call, and the client
  sends it when constructed with `{ token }`. This is a lock for a gateway you
  host, not a login: on a shared one a token someone else issues is a thing they
  can revoke, which is the dependency this project exists to remove. Only a
  gateway in that mode serves `listPayments()`, because a list on a shared one
  would hand every caller everyone else's payments, and there the correlation
  costs nothing since you are the only caller. The bearer covers the WebSocket
  handshake too, and no browser can put a header on a socket, so a configured
  token also sends every socket through a ticket. Nothing to switch on: the direct
  path would answer 401.
- **`watchPayment(params)`, handing over an invoice you obtained yourself.** The
  gateway polls the verify URL and checks preimages as it always did, but it is
  given only a hash, a URL and an expiry. Creating a payment tells it who is
  being paid and how much, and a gateway that knows can refuse one recipient
  rather than all of them. Told this little, the only refusal left to it is
  refusing everyone, which is visible and is what makes leaving cheap. What it
  still learns is the recipient's domain, out of the verify URL, so this narrows
  the target rather than erasing it. `sealed` is stored and returned untouched
  for whatever the watcher needs and the gateway should not have, encrypted by
  you. `lnurlPayEndpoint` does the whole thing for you under `blind: true`.

  `seal` and `unseal` are exported and the endpoint's `sealed: { secret, data }`
  uses them, so the plaintext version cannot be written. That shape exists
  because the documented "encrypt it yourself" failed the first time it was
  tried: the obvious callback returned a readable string and the amount landed
  in the gateway's database with nothing erroring. AES-GCM over WebCrypto, a
  secret under 32 characters is refused, and `unseal` answers null for a foreign
  or edited blob rather than throwing.

  A hash already watched answers 409 with `PAYMENT_ALREADY_WATCHED`, which is
  exported. The payment id is an HMAC of the payment hash and that id is the read
  capability, so returning the stored record would turn a value every payer holds
  into a key for it. An identical repeat still succeeds, and the blind endpoint
  treats the 409 as success since the invoice is watched either way.
- **`Idempotency-Key`, as a second argument to `createPayment`.**
  `createPayment(params, { idempotencyKey })` makes the POST safe to retry. The
  gateway claims the key before it contacts any wallet rather than after the
  invoice comes back, which is what closes the window a client's own timeout fires
  in. A repeat of a finished request replays its payment, a repeat that arrives
  mid-flight throws the new `IdempotencyConflictError` with
  `conflict: "request-in-flight"`, and the same key sent for a different request
  throws it with `conflict: "key-reused"`. A request that mints nothing hands its
  key back. Keys live 24 hours, shorter than a payment, so a replay naming a
  pruned payment is a `ProblemError` with status 410 and never a second mint.
- **`proveOrigin(payment, request)`, the origin proof.** The second argument is
  the same `CreatePaymentParams` object you passed to `createPayment`, not a list
  of addresses, so the amount the caller asked for is the reference for every
  amount comparison. Seven checks in order. The chosen address is one you
  actually listed. The reported `amountMsat` equals the `amountMsat` you asked
  for. The invoice decodes to the payment hash the report claims. The invoice's
  own amount equals the amount you asked for, which an invoice naming no amount
  fails. The sha256 of the `metadata` served at
  `https://domain/.well-known/lnurlp/user` equals the invoice's description hash,
  which is LUD-06 and pins the invoice to that user rather than merely to that
  domain. The payment's `verifyUrl` shares an origin with the `callback` that
  same endpoint publishes. A GET of the `verifyUrl`, which is LUD-21, echoes a
  `pr` equal to the invoice in hand, compared ignoring case because bech32 is
  case insensitive. The first four checks touch no network at all. The two
  fetches that remain go to the recipient's own server, and the well-known URL is
  built from the address as the caller wrote it, with only the domain lowercased
  because host names are case insensitive, so the gateway's spelling of the
  address cannot steer the proof at a different account on the same host.
  `createPayment` runs the whole thing for you unless you construct the client
  with `{ verify: false }`.
- **`proveSettlement(payment, request)`, the only proof that the money arrived.**
  It runs the full origin proof first, because a `verifyUrl` the gateway invented
  would otherwise be answering for itself, then reads `settled` and `preimage`
  from the recipient's own LUD-21 verify endpoint. It returns the preimage when
  the recipient says it settled, `null` when the recipient says it has not,
  throws `GatewayCheatError("preimage_mismatch")` when the released preimage does
  not hash to the payment hash, and throws `UnverifiedRecipientError` when the
  recipient could not be reached to ask. Nothing else in this package establishes
  that a payment was made; a `paid` status, a webhook and `isProvablyPaid` are
  all the gateway talking about itself.
- **`isProvablyPaid(payment)`, a self-consistency check and not a proof.** It
  asks whether the gateway's own report hangs together: the status is `paid`, the
  invoice carries the payment hash the report claims, and the preimage hashes to
  that hash. Every input comes from the gateway, so a gateway that invents a
  preimage, derives its hash and issues an invoice carrying that hash passes it.
  It catches a broken or careless gateway, not a lying one. `getPayment` and
  `waitForPayment` refuse a `paid` payment that fails it with
  `GatewayCheatError("preimage_mismatch")` unless the client was constructed with
  `{ verify: false }`, which is a floor under the reporting and not a proof of
  payment. Call `proveSettlement` when it matters.
  `preimageMatchesHash(preimage, paymentHash)` is the primitive underneath, and
  it is the honest name for what both of them do.
- **`GatewayCheatError`, and the distinction it is careful to keep.** A check
  that ran and failed throws `GatewayCheatError` with a machine code:
  `address_not_requested`, `hash_mismatch`, `amount_mismatch`,
  `description_hash_mismatch`, `verify_url_foreign`, `invoice_not_issued`,
  `preimage_mismatch`. A check that could not run, because the recipient's server
  was down, answered garbage or the browser was CORS-blocked, throws
  `UnverifiedRecipientError` with the address and the cause instead. That second
  error is explicitly not an accusation. Silence from a wallet provider is not
  evidence against the gateway, and the type system says so.
- **RFC 9457 error classes.** Every non-2xx answer arrives as
  `application/problem+json` and becomes a `ProblemError` carrying `type`,
  `title`, `status` and `detail`. `status` is always the HTTP status of the
  response: a problem document claiming a different one does not override it. The
  one minted problem type,
  `urn:problem-type:thunder-bridge:no-wallet-available`, becomes
  `NoWalletAvailableError`, a `ProblemError` subclass whose `wallets` array says
  what each address on your list did: `address-unusable`, `unreachable`,
  `amount-not-accepted`, `cannot-prove-delivery` or `invoice-refused`. That array
  is always an array, a malformed or missing `wallets` field yields `[]` and
  entries that are not objects with an `address` are dropped, so a caller can map
  over it without guarding. You get the per-wallet reasons, not just a failed
  request, which is enough to tell a typo apart from a provider outage apart from
  a provider that cannot prove delivery.
- **WebCrypto-only webhook verification.** `parseWebhookRequest(request,
  secret)`, `parseWebhook(body, signature, secret)` and
  `verifyWebhookSignature(body, signature, secret)` compute HMAC-SHA256 through
  `crypto.subtle` over the raw body, accept the `X-Signature` header with or
  without its `sha256=` prefix, and compare in constant time. The two parsing
  functions return `null` for a missing header, a bad signature, and also for a
  correctly signed body that does not read as a payment, so a malformed delivery
  is a `null` to handle and never a thrown `SyntaxError` or a `Payment` whose
  fields are quietly `undefined`. They authenticate the sender
  and nothing more: a verified `paid` webhook proves the gateway sent it, not
  that the recipient was paid, so run `proveSettlement` before you act on one.
  All three are async, which is the price of `crypto.subtle`, and the reward is
  that they run wherever `fetch` does: a browser, Cloudflare Workers, Deno, Bun,
  Node. The 0.x implementation reached for `node:crypto` and simply could not.
- **`decodeInvoice(bolt11)` and the `Invoice` type.** A dependency-free bech32
  reader returning `paymentHash`, `descriptionHash` and `amountMsat`, each `null`
  when the invoice does not carry it. Undecodable input, including a BOLT12
  offer, yields an invoice with every field null rather than an exception, so the
  verification path treats a malformed invoice as a failed check and never as a
  crash. It reads the fields, it does not validate the bech32 checksum or the
  invoice signature; no check in this package rests on either, the recipient's
  own echo of the invoice string does that work.
- **QR rendering.** `invoiceToSvg(destination, { size?, color? })` and
  `invoiceToDataUrl` for an `<img>` `src`, emitting the uppercase `LIGHTNING:`
  URI so the code stays in alphanumeric mode and scans small. A lightning
  address is taken too and keeps its case, so a tip jar can show a QR with no
  invoice behind it.
- **A QR for your own trigger.** `lnurlToSvg(endpoint)`, `lnurlToDataUrl` and
  `toLnurl` bech32-encode the URL `lnurlPayEndpoint` runs on as the `LNURL1`
  string LUD-01 defines, uppercase as that spec asks a QR to be. Nothing in it
  expires, so one printed code serves every payer, which is the whole point of a
  trigger. Verified against the worked example in LUD-01 itself.
- **Exported types:** `Payment`, `PaymentStatus`, `CreatePaymentParams`,
  `WalletFailure`, `WalletReason`, `GatewayCheatCode`, `Invoice`,
  `ThunderBridgeOptions`, `WaitOptions`, `QrOptions`.
- **One runtime dependency, `uqr`, for the QR matrix.** HMAC comes from
  `crypto.subtle`, and SHA-256, bech32 and the LNURL plumbing are in-package.
  That is a claim about the install and not about there being nothing to audit:
  dropping `@noble/secp256k1` moved the hashing into this repository, where
  `src/sha256.ts` is a hand-written SHA-256 that reviewers should read as
  carefully as they would a dependency.
- **Node 22 or newer**, ESM and CommonJS, with per-condition type resolution so
  a `require` consumer gets `.d.cts` and not ESM-flavoured types.
- **A type-checked test suite.** The repository carries `tsconfig.test.json`, and
  `npm run typecheck` now runs over `src` and `test` rather than `src` alone, so
  a test that no longer matches the public surface fails the check instead of
  passing silently. The published tarball still contains `dist` only.

### Changed

- The problem type namespace is `urn:problem-type:thunder-bridge:` now that `direct`
  has left the project's name. A problem type is an identifier clients branch on, so
  `isProblemType` reads both spellings and the gateway emits only the new one, which
  means an updated client still types the errors of an instance that has not been
  redeployed.
- The sealing key's HKDF info string dropped `direct` with it, so a blob sealed by
  0.8.0 cannot be unsealed by 0.8.1. Nothing sealed exists yet, and this was the last
  moment that was true.

### Security

- **Both verification fetches are bounded to public https hosts.** The guard
  refuses anything that is not `https:`, the IPv4 ranges `0/8`, `10/8`, `127/8`,
  `100.64/10`, `169.254/16`, `172.16/12`, `192.168/16` and `240/4`, the IPv6
  unspecified and loopback addresses, unique local `fc00::/7` and link local
  `fe80::/10`, IPv4-mapped IPv6 that lands in any refused IPv4 range, a
  single-label host, the trailing-dot form such as `localhost.`, and the
  `.localhost`, `.local`, `.internal`, `.lan`, `.arpa`, `.test` and `.invalid`
  suffixes. A hostile Lightning address therefore cannot aim the SDK at an
  obvious loopback or private-range target.
- **That guard is not absolute.** Both fetches use
  the default redirect handling, so only the first hop is vetted: a public host
  that answers `302` with a private address is followed. Name resolution is not
  inspected either, a public name whose A record points into private space
  passes. Run the SDK where an outbound request to your own network would not
  matter, or put an egress policy in front of it.
- **The QR `color` option is validated against an anchored allowlist** before it
  reaches the SVG: short or long hex with optional alpha, `rgb()` or `rgba()`, or
  a bare CSS colour name. Every branch of the pattern is anchored at both ends,
  so a value cannot carry extra markup out of the `fill` attribute; anything else
  throws.
- **A fiat price is rounded up to a whole satoshi.** `fiat("0.21", "USD")` used to hand
  back whatever millisatoshi the rate came to, and a wallet asked for a fraction of a
  satoshi answers `amount must be a whole sat amount` and issues nothing, so the gateway
  had no invoice to watch. Rounding up rather than down means the rounding is never the
  shop's loss. `msatFor` is unchanged and still returns the raw conversion.
- **`new ThunderBridge(url)` refuses a url that is not http or https**, naming the
  value it was handed. It used to take anything and fail at the first request with
  whatever the runtime said, which in a browser is a bare `Failed to fetch` pointing
  at no line in particular. A gateway that cannot be a gateway is a mistake in the
  caller's configuration, and now the caller meets it where they wrote it.

### Migration

There is none, by construction. Donations and payments are not the same object
and the gateways are not the same service, so no shim could be honest about what
it was doing. Point new code at a Thunder Bridge gateway and write it
against `createPayment`, which proves the invoice's origin as it hands it back,
and `proveSettlement`, which is what you call before you treat a payment as
received. Old code has to vendor the 0.7.x client, which is only in git now.
