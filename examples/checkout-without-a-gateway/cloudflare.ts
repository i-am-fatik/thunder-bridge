import { plainFetch } from "thunder-bridge/shop";

import { type Settings, type Sql, shopOn } from "./main.ts";

interface Table {
  prepare(query: string): {
    bind(...values: unknown[]): { all(): Promise<{ results: Awaited<ReturnType<Sql>> }> };
  };
}

type Bindings = Settings & { SHOP: Table };

let shop: ReturnType<typeof shopOn> | undefined;

function shopIn({ SHOP, ...settings }: Bindings) {
  shop ??= shopOn(
    async (query, ...values) =>
      (
        await SHOP.prepare(query)
          .bind(...values)
          .all()
      ).results,
    settings,
    plainFetch,
  );

  return shop;
}

export default {
  fetch: (request: Request, bindings: Bindings) => shopIn(bindings).fetch(request),
  scheduled: (_event: unknown, bindings: Bindings) => shopIn(bindings).reconcile(),
};
