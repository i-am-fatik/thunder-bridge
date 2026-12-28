# Proving a payment

What is checked before a payment counts. Quickstart is in the [SDK README](../sdk/README.md).

A payment is proved by its preimage, the secret whose sha256 is the invoice's payment hash.
The recipient's wallet releases it once the invoice is paid, at a `verify` address LUD-21
defines.

## Before an invoice is shown

`Shop` asks the recipient's wallet for the invoice and holds it against what it asked for.
Any failure refuses the invoice, so the payer never sees one that could not be proved.

| Check | Rules out |
|---|---|
| the wallet's metadata names the address, as LUD-16 requires | an account you did not name |
| the invoice carries exactly the amount asked for | billing more or less |
| the invoice commits to that metadata, or to the receipt request sent with it | an invoice made for something other than your address |
| the `verify` address is on the origin the wallet published for its invoices | a proof served by somebody else |
| `verify` names the same invoice and says it is unpaid | an invoice that could never be proved, or is paid already |

`invoiceFrom` alone runs the first three and only requires that a public `verify` address
is there.

## When an order is paid

`shop.confirmPayment` hashes the preimage, finds the invoice with that payment hash, and marks the
order paid only when the invoice was made for that order. Who brought the preimage does not
matter: the payer's page, `shop.reconcile`, or a receipt.

## The host guard

Every wallet URL your shop asks must be public https. The guard judges the host by its
name or IP literal and refuses loopback, link-local, private, carrier-grade NAT,
documentation, benchmarking and multicast ranges, unique local IPv6, and IPv6 that
embeds a refused IPv4 address. It also refuses a host with no dot, such as `nas`, and a
host whose last label is `localhost`, `local`, `internal`, `lan`, `arpa`, `test` or
`invalid`, with or without a trailing dot. It reads an answer up to 256 KiB and no
further. It follows at most two redirects, checks each hop again, and never lets a question
to `verify` leave its origin.

Every address the name resolves to has to be public too, and the connection is pinned to the
addresses that were checked. `plainFetch` gives up the pin, so a name that turns private
between the check and the connection is not caught.

## Who you still have to trust

| | You trust it with | It cannot |
|---|---|---|
| the recipient's wallet provider | that its metadata and its invoice are yours, and that a preimage it releases means the money arrived | change the amount, or the invoice after your shop accepted it |
| the recipient | that the sum they asked for is the sum they are owed | nothing here checks this at all |

## What follows from that

- **An order rests on the preimage alone.** The shop asked for the invoice itself and holds its
  payment hash, so a page, a receipt or a stranger can only bring the preimage or fail.
- **A sale from a printed code is a report.** The payer's phone asked for that invoice. The
  shop checks the amount, the commitment and that your wallet names the invoice, which stops
  a payment made to somebody else's node. A payer with an account at your own wallet provider
  may still pay themselves and pass. Such a sale never starts a delivery, and the
  recipient's wallet has the last word on it, never the payer's screen.
- **The wallet provider sees the payer's IP address**, because their page asks it directly.
- **Receipts are public.** With `nostrReceipts` set, the wallet publishes a Nostr receipt for every
  payment. It carries the amount and a random id, never a label or an order, and anyone who
  collects them can add up the sales. Leave `nostrReceipts` out to have none.
- **Whoever controls the function can change the address** that later payments go to. Nothing
  it holds can spend what was already received.
- **A closed page is found by the schedule**, so once a minute at best. An invoice is asked
  about until an hour after it runs out, longer while the wallet gives no clear answer, and
  after a day it is reported to you as unresolved.
- **An address is not a person.** Proving that an invoice belongs to an address never proves
  that the address belongs to whoever you think it does.
