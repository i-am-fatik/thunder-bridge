import { Database } from "bun:sqlite";
import type { ShopConfig } from "thunder-bridge/shop";

import { type Settings, type Sql, shopOn } from "./main.ts";

const EVERY_MINUTE_MS = 60_000;
const LARGEST_BODY_BYTES = 65_536;

export async function serveShop(
  settings: Settings,
  { file = "shop.sqlite", port = 3000, walletFetch }: ServeOptions = {},
) {
  const schema = await Bun.file(`${import.meta.dir}/schema.sql`).text();
  const database = new Database(file, { create: true });
  database.exec("PRAGMA journal_mode = WAL");
  database.exec(schema);
  const sql: Sql = async (query, ...values) =>
    database.query(query).all(...values) as Awaited<ReturnType<Sql>>;
  const shop = shopOn(sql, settings, walletFetch);

  const built = await Bun.build({
    entrypoints: [`${import.meta.dir}/page.ts`],
    target: "browser",
    minify: true,
  });
  const script = await built.outputs[0]?.text();
  const server = Bun.serve({
    port,
    maxRequestBodySize: LARGEST_BODY_BYTES,
    routes: {
      "/": new Response(Bun.file(`${import.meta.dir}/public/index.html`)),
      "/page.js": new Response(script, { headers: { "content-type": "text/javascript" } }),
    },
    fetch: shop.fetch,
  });
  setInterval(() => {
    shop.reconcile().catch((failed) => console.error(`this run failed: ${failed}`));
  }, EVERY_MINUTE_MS);

  return { server, sql, reconcile: shop.reconcile };
}

interface ServeOptions {
  file?: string;
  port?: number;
  walletFetch?: ShopConfig["walletFetch"];
}

if (import.meta.main) {
  const {
    LIGHTNING_ADDRESS,
    PRINTED_CODES = "{}",
    NOSTR_SHOP_ID = "",
    NOSTR_RELAYS = "",
  } = Bun.env;
  if (LIGHTNING_ADDRESS === undefined) {
    throw new Error("LIGHTNING_ADDRESS has to be the Lightning address the money goes to");
  }
  const { server } = await serveShop({
    LIGHTNING_ADDRESS,
    PRINTED_CODES,
    NOSTR_SHOP_ID,
    NOSTR_RELAYS,
  });
  console.log(`the shop is open at ${server.url}`);
}
