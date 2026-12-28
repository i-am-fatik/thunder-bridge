# Why it is built this way

The decisions behind the package and the options that were rejected. What is checked is in
[proving-a-payment.md](proving-a-payment.md), and every export is in [api.md](api.md).

## Nothing of ours runs

Up to 3.x a server of this project polled the wallet and told the shop. The client then had
to check everything that server said, and the shop had to run it or trust whoever did. The
payer's page can ask the wallet itself, because LUD-01 requires wallets to answer browsers, and
the shop needs only the preimage. A page that cannot read the wallet's answer can ask the shop
through `askShop`. So the server and everything that distrusted it went in 4.0.
What it costs is that a closed page is usually found within a minute, not within seconds.

## The page asks, the schedule catches the rest

`watchInvoice` asks every three seconds and stops while the page is hidden. A shop that asked
for every payer would spend its free requests on people who are still looking for their phone.
`shop.reconcile` asks only about invoices no page has proved yet, the ones asked longest ago
first, a few on each run, so invoices the wallet never answers about cannot keep the others waiting.

## The shop brings the storage

`ShopStore` is an interface and no database ships with the package. What its methods have to
hold to, and why, is on `ShopStore` in [api.md](api.md).

## The BOLT11 decoder is hand-rolled

The package decodes BOLT11 with its own Bech32 code and no library, because the
amount and the payment hash it reads out are what every later check compares
against. It is pinned to the spec vector plus two real invoices whose payment
hashes a Rust `lightning-invoice` build produced, so both implementations agree
byte for byte.

## Talking to a stranger

Every request of the shop to a wallet goes through one function, `ask` in `core/outbound.ts`,
because those URLs were named by somebody else: the address by whoever configured
it, the callback and `verify` by the wallet behind it, or by a payer's phone, which
is held to the wallet's origin.

What `ask` refuses and where it stops is in
[the host guard](proving-a-payment.md#the-host-guard).

The redirect was the exploitable part. Left to itself `fetch` follows redirects
unchecked, so a URL that passes every check on hop one can land on
`http://169.254.169.254/` on hop two and hand back the cloud metadata service.
Following the chain by hand is the only way the guard sees the destination finally
reached.

Checking the resolved address rather than the name is one layer, and the transport
is the other. By default the shop connects to the address the guard verified instead of
letting the name resolve a second time, so a record that flips between the check
and the connection changes nothing. `plainFetch`, which Cloudflare Workers need, gives
this layer up. A name openly pointing inside is refused before a
socket opens, and the https requirement means an attacker also needs a certificate
the internal service will serve. Refusing when *any* address is private, rather
than when all of them are, costs availability in one case: a wallet whose DNS
answers with a stray private record alongside good ones is refused entirely.

A request to a wallet carries an `accept` header and nothing else, so a redirect has no
credential to carry off. One that does not say where to is refused rather than retried.

A question to a `verify` address follows a redirect only to another path of the same origin.
A preimage proves itself wherever it comes from. Which invoice an answer is about, and that it
is still unpaid, is only the wallet's word, so it has to come from the wallet.
