# Proving a payment

What is checked before a payment counts. Quickstart is in the [SDK README](../sdk/README.md).

A payment is proved by its preimage, the secret whose sha256 is the invoice's payment hash.
The recipient's wallet releases it once the invoice is paid, at a `verify` address LUD-21
defines.

## Before an invoice is shown

`Shop` asks the recipient's wallet for the invoice and holds it against what it asked for.
Any failure refuses the invoice. Whether the wallet will release the preimage cannot be checked
before somebody pays. Wallets known to keep it are refused by their domain. When another wallet
says paid and keeps the preimage, the payment is reported to you as unresolved.

| Check | Rules out |
|---|---|
| the wallet's metadata names the address, as LUD-16 requires | an account you did not name |
| the invoice carries exactly the amount asked for | billing more or less |
| the invoice commits to that metadata, or to the receipt request sent with it | an invoice made for something other than your address |
| the `verify` address is on the origin the wallet published for its invoices | a proof served by somebody else |
| `verify` names the same invoice and says it is unpaid | an address that answers for another invoice, or an invoice that is paid already |

`invoiceFrom` alone runs the first three and only requires that a public `verify` address
is there.

## When an order is paid

`shop.confirmPayment` hashes the preimage, finds the invoice with that payment hash, and marks the
order paid only when the invoice was made for that order. Who brought the preimage does not
matter: the payer's page, `shop.reconcile`, or a receipt.

## The host guard

Every wallet URL your shop asks must be public https. The guard judges the host by its
name or IP literal and refuses loopback, link-local, private, carrier-grade NAT and
multicast ranges, the IPv4 documentation and benchmarking ranges, unique local IPv6, and
IPv6 that embeds a refused IPv4 address. It also refuses a host with no dot, such as `nas`, and a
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
| the recipient's wallet provider | that its metadata and its invoice are yours, that it says when an invoice is paid and releases the preimage, and that a released preimage means the money arrived. A custodial one also holds that money | change the amount, or the invoice after your shop accepted it |
| the exchanges, when you price with `fiat` | the rate, by default the median of at least two answers | differ by more than 2 percent, no price is given then |
| the recipient | that the sum they asked for is the sum they are owed | nothing here checks this at all |

## What follows from that

- **A sale from a printed code is a report.** The payer's phone asked for that invoice. The
  shop checks the preimage, the amount, the commitment and that your wallet names the invoice,
  which stops a payment made to somebody else's node. With `nostrReceipts` set, a receipt your wallet
  signed records the sale too, even without a preimage. A payer with an account at your own wallet provider
  may still pay themselves and pass. Such a sale never starts a delivery, and the
  recipient's wallet has the last word on it, never the payer's screen.
- **A printed link pays whoever it names.** The address is in the link, so anyone can print a
  code that opens your page and pays them. That payer still sees it as paid. Look at your
  printed codes now and then.
- **The wallet provider sees the payer's IP address**, because their page asks it directly.
- **Receipts are public.** With `nostrReceipts` set, a wallet that supports Nostr zaps publishes a
  receipt for every payment, and any other wallet publishes none. It carries the invoice, the
  amount and a random id, never a label or an order, and anyone who collects them can add up
  the sales. A printed QR sends the same id every time, so anyone who scanned it can add up
  the sales of that label too. Leave `nostrReceipts` out to have none.
- **Whoever controls the function can change the address** that later payments go to. Nothing
  it holds can spend what was already received.
- **A closed page is found by the schedule**, so once a minute at best. An invoice is asked
  about until an hour after it runs out, then written off if the wallet says it is unpaid. While
  the wallet gives no clear answer the shop keeps asking, and a day after the invoice ran out it
  is reported to you as unresolved.
- **A printed payment can be missed when the page is closed.** When a phone tells the
  shop of an invoice, the shop asks about it for about a week at most, even when the wallet lets
  it be paid for a month. The shop keeps at most `maxOpenPrinted` unpaid ones at a time, and anyone with a printed code
  can use them all up. After that only a receipt, or the payer opening the link again, tells you
  of the payment.
- **An address is not a person.** Proving that an invoice belongs to an address never proves
  that the address belongs to whoever you think it does.
