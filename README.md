# thunder-bridge

[![ci](https://github.com/i-am-fatik/thunder-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/i-am-fatik/thunder-bridge/actions/workflows/ci.yml)

Lightning payments from the payer straight into the recipient's own wallet, for a shop
made of a few functions, a small database and a schedule that runs once a minute.

Start with the npm package's [README](sdk/README.md), or with
[a whole shop](examples/checkout-without-a-gateway) for Cloudflare Workers or Bun.

## Work on it

It needs Bun 1.3.14 or newer and nothing else.

```bash
bun install
bun run build
bun run test
```

| Command | What it does |
|---|---|
| `bun run test` | every test of the repository and of the package |
| `bun run typecheck` | types of both |
| `bun run lint` | formatting and braces |
| `bun run docs` | writes [docs/api.md](docs/api.md) from the code |

## Limits

- **A Lightning address needs LUD-21.** Only a wallet that releases the preimage at a
  `verify` address can be used. The [SDK README](sdk/README.md#which-wallets-work) lists
  them, and [docs/lud21-coverage.md](docs/lud21-coverage.md) says how they were measured.
- **No fee, and no privacy layer.** The payer sees the recipient's real invoice and node.
- **No BOLT12.** Fetching an invoice from an offer needs a node.

## Bank transfers, NWC and the gateway

Version 4 has none of them. [3.0.1](https://www.npmjs.com/package/thunder-bridge/v/3.0.1)
is the last one that does. It gets no more fixes, and it can take an unpaid NWC invoice for a
paid one. The gateway has no images anymore, its source stays at the tag
[v3.0.2](https://github.com/i-am-fatik/thunder-bridge/tree/v3.0.2), and the
[changelog](sdk/CHANGELOG.md) says what replaces each removed part.

## More

- [docs/proving-a-payment.md](docs/proving-a-payment.md) - what is checked, and who you
  still have to trust
- [docs/design.md](docs/design.md) - why it is built this way
- [SECURITY.md](SECURITY.md) - reporting a vulnerability, and what is not promised

MIT.
