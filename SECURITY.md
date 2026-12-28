# Reporting a vulnerability

Use GitHub's private vulnerability reporting on this repository: **Security → Report a
vulnerability**. Only the maintainers can read that channel. Do not open a public issue
for anything that lets someone take money or forge a payment.

There is no bounty. You get an answer, credit in the release notes if you want it, and
the fix shipped as fast as one person can ship it.

## What is in scope

The `thunder-bridge` npm package from version 4 on, and the recipe in `examples/`. Report a way to:

- have an order marked paid without the preimage of its invoice
- have a shop show an invoice that is not the recipient's own
- reach an address [the host guard](docs/proving-a-payment.md#the-host-guard) refuses

What is not promised is in
[who you still have to trust](docs/proving-a-payment.md#who-you-still-have-to-trust) and
[what follows from that](docs/proving-a-payment.md#what-follows-from-that), and `plainFetch`
goes without the pin of the host guard. A report of one of those limits is a documentation
question, not a vulnerability.

## What is not in scope

Versions before 4, with the gateway, bank transfers and NWC, get no more fixes.

No live shop or wallet is a test target. A finding about the code stands without a
demonstration against somebody's money.
