# Which wallets work

A payment can be proved only when the recipient's Lightning address publishes a LUD-21
`verify` URL **and** releases the preimage through it.

Measured 2026-08-12 with 124 addresses on 96 domains. 31 domains were usable, 44 had no
`verify`, 1 answered without a preimage and 20 could not be settled. The lists below name
wallets only, and [`lud21-measured.json`](lud21-measured.json) holds every domain. A listed
wallet that run did not settle was measured by hand on 2026-08-01. A wallet that shipped
LUD-21 since is still listed as not working.

Support belongs to the address domain, not to the app. The same app on another
domain can answer differently.

## Wallets that work

The [SDK README](../sdk/README.md#which-wallets-work) lists them. CI checks its survey date and
that the snapshot holds every domain in it, not that the domain was usable.

Blink is the easiest to point somebody at. Its non-custodial accounts shipped on
Spark on 2026-06-24, and the address stays `username@blink.sv` whether or not the
account holds its own keys. Cake, Breez and Blitz resolve to the same Spark SSP
node. Blitz answers `verify` from a server of its own, so its support can change alone. A
BTCPay Server of your own answers from v2.3.8. Support merged on 2026-04-11 in
PR #7250 and shipped on 2026-04-23 as a per-store toggle, on by default. A
self-hosted BTCPay older than that answers no.

## Wallets that do not work

Their addresses carry no `verify` at all, so an invoice from them is refused before
anybody is shown it:

Wallet of Satoshi, Strike, Cash App, ZBD, Primal, Fountain, Yakihonne, Noah,
Shockwallet, npub.cash, npubx.cash, sats.mobi, vipsats.app, vlt.ge, and every
LNbits wallet, bare on a live instance and with no `verify` anywhere in the
lnbits/lnurlp source.

ZEUS Pay (`zeuspay.com`, `zeusnuts.com`) and ecash.love answer `verify` without a
preimage. A `settled: true` with no preimage proves nothing, because nothing binds
it to the payment hash. The package treats them like a wallet with no `verify` and
refuses them by the denylist in [How the code uses this](#how-the-code-uses-this).

## Wallets not measured yet

Phoenix, Pouch, AQUA and Fedi: no live address of theirs turned up in any sample,
so they are unmeasured rather than refused.

## How this was measured

Only two pages on the web name any implementer, so support is measured.
[`tools/lud21-harvest.ts`](../tools/lud21-harvest.ts) collects Lightning addresses from
nostr `lud16` fields on six relays. It asks up to two addresses per domain, and up to six
where two settled nothing, for a throwaway invoice each. A domain is usable when the `verify`
URL of one of them answers with a `preimage` field and a `settled` that is true or false.
Nothing is paid, so no run ever sees a released preimage. The run does not check `pr`
either, and `Shop` refuses a wallet whose `verify` leaves it out.

`.github/workflows/lud21.yml` runs it on the first of each month, and
`tools/lud21-report.ts` compares the run with the committed snapshot,
[`lud21-measured.json`](lud21-measured.json). The run fails when a domain usable in the
snapshot conclusively has no `verify` or no preimage field any more, or when a denylisted
domain has both now. It changes no file, and a newly usable domain is only named in its
summary.

To refresh the snapshot, run `bun tools/lud21-harvest.ts "$(date -u +%Y-%m-%d)"`. Then edit
this page, and the wallet list and survey date in the SDK README.

**A broken account looks like a domain with no LUD-21.** In the snapshot one of the two
`@getalby.com` addresses issued no invoice, and only the other showed that Alby answers
`verify`. A domain whose every sampled address was broken is unmeasured, not refused.

The `verify` URL shapes seen, for debugging a client against them:

| Wallet | verify URL shape |
|---|---|
| Alby | `/lnurlp/{user}/verify/{id}` |
| coinos | `/api/lnurl/verify/{uuid}` |
| Blink | `lnurl.blink.sv/verify/{hash}` |
| Minibits | `/.well-known/lnurlp/verify/{hash}` |
| Cake, Breez and the Spark-hosted brands | `/verify/{hash}` |
| Blitz Wallet | `/.well-known/lnurlverify/...` (also returns `expired`) |
| BTCPay Server >= v2.3.8 | `/lnurlp/verify/{hash}` |

libernet.app ships `"verify": null`. Check the value, never the key.

## Detecting support

`verify` appears only in the callback response, never in the initial payRequest.
Detecting support therefore costs one throwaway invoice per recipient, and there is
no cheap pre-flight.

## Does the invoice bind to the metadata

The shop needs the invoice's `h` tag to equal the sha256 of the `metadata` the
address serves, because that pins an invoice to one user rather than to the whole
domain. LUD-06 mandates it. With `nostrReceipts` set, a wallet that signs receipts has to
commit to the receipt request instead, which the list below does not cover. Measured 2026-08-01 by minting a throwaway invoice and
hashing the metadata beside it:

- **Binds:** coinos, Alby, Stacker News, Cash App, Bitrefill, ZBD.
- **Does not bind:** primal.net serves an `h` that is not its metadata hash.

Of the wallets that work, coinos and Alby are on that list and bind. The others are
not recorded here, and the package refuses an unbound invoice from any of them. The
one server that failed had no `verify` and was refused anyway. Recheck this as the
list of wallets that work grows.

`access-control-allow-origin` is present on both the `.well-known` endpoint and the
`verify` URL for coinos, Alby and Stacker News, so a browser can run the proof
itself with no proxy. The other wallets that work were not checked for it. Without it
`watchInvoice` can only learn of the payment through `askShop`, and `startPrintedPayment` fails.

## Why a recipient without LUD-21 cannot be proved

After a payment settles, the preimage exists in three places: the recipient's node, which
generated it, the payer's wallet, which learned it from the route, and every node that
forwarded it. Nothing writes it anywhere public, so one of them has to hand it over. A payer
who scans a QR with a phone has walked away, which leaves the recipient's wallet.

Surveyed 2026-08-17, none of these does it either:

- LNURL specs LUD-01 through LUD-23 carry no verification except LUD-21.
- LUD-09 and LUD-10 prove only to the payer.
- NIP-57 zap receipts carry `preimage` as a MAY, and only where the provider speaks
  nostr at all.
- Keysend lets the payer pick the preimage, so no receipt property exists.
- BOLT12 is signed by the recipient, as BOLT11 is.
- Channel balances are private, so nothing can be inferred by watching.

A node that holds the payer's payment until it has paid the recipient does learn the preimage.
It also puts a server and its money between the two, which this package does not.

## How the code uses this

Whether a `verify` URL releases a preimage cannot be tested before someone pays.
The wallets that answer without one are therefore a denylist,
`VERIFY_WITHOUT_PREIMAGE` in [`core/lnurl.ts`](../core/lnurl.ts). It is checked
against the address domain and its subdomains before any request goes out. Such a
recipient is refused before an invoice exists, instead of after a payment nobody can prove.

Extend this page and that const together. The denylist does not catch an address on a
domain of its own whose invoices and `verify` both come from a denylisted wallet. The
survey does not record where `verify` is served, so it cannot show such an address.
