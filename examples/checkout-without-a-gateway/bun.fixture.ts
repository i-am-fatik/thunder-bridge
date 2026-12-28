import { Resolver } from "node:dns/promises";

import { serveShop } from "./bun.ts";

const { STUB_WALLET, SETTINGS } = process.env as Record<string, string>;

Resolver.prototype.resolve4 = (async () => ["93.184.216.34"]) as never;
Resolver.prototype.resolve6 = (async () => []) as never;

const shop = await serveShop(JSON.parse(SETTINGS as string), {
  file: ":memory:",
  port: 0,
  walletFetch: (url, _sent, signal) =>
    fetch(`${STUB_WALLET}?url=${encodeURIComponent(url)}`, { signal }),
});

const control = Bun.serve({
  port: 0,
  routes: {
    "/reconcile": async () => {
      await shop.reconcile();
      return new Response("reconciled");
    },
    "/rows": async (request: Request) => Response.json(await shop.sql(await request.text())),
  },
});

console.log(JSON.stringify({ shop: shop.server.port, control: control.port }));
