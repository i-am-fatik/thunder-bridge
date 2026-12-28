import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";

import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { type Issued, StubWallet } from "../../sdk/test/stubs.ts";
import { inWorkers } from "../../tools/workers.ts";

const HERE = "examples/checkout-without-a-gateway";
const PRINTED_CODE_ID = "c0de4";
const SETTINGS = {
  LIGHTNING_ADDRESS: "shop@wallet.example.com",
  PRINTED_CODES: JSON.stringify({ [PRINTED_CODE_ID]: { leastSats: 5000, mostSats: 5000 } }),
  NOSTR_SHOP_ID: "",
  NOSTR_RELAYS: "",
};
const TABLES = ["orders", "invoices", "relays", "problems"];

type Rows = Record<string, unknown>[];

interface Host {
  ask: (path: string, body?: unknown) => Promise<Record<string, unknown>>;
  reconcile: () => Promise<unknown>;
  rows: (query: string) => Promise<Rows>;
  stop: () => Promise<unknown>;
}

const wallet = new StubWallet();
const schema = readFileSync(`${HERE}/schema.sql`, "utf8");
const said = (body: unknown) =>
  body === undefined ? {} : { method: "POST", body: JSON.stringify(body) };

async function onWorkers(): Promise<Host> {
  const running = await inWorkers(`${HERE}/cloudflare.ts`, ({ url }) => wallet.answer(url), {
    bindings: SETTINGS,
    d1Databases: ["SHOP"],
  });
  const database = await running.getD1Database("SHOP");
  for (const statement of schema.split(";").filter((one) => one.trim() !== "")) {
    await database.prepare(statement).run();
  }
  const worker = await running.getWorker();

  return {
    ask: async (path, body) =>
      (await (
        await running.dispatchFetch(`https://shop.example.com${path}`, said(body))
      ).json()) as Record<string, unknown>,
    reconcile: async () => {
      const { outcome } = await worker.scheduled({ cron: "* * * * *" });
      expect(outcome).toBe("ok");
    },
    rows: async (query) => (await database.prepare(query).all()).results as Rows,
    stop: () => running.dispose(),
  };
}

async function onBun(): Promise<Host> {
  const internet = createServer(async (request, response) => {
    const url = new URL(request.url as string, "http://stub").searchParams.get("url") as string;
    const answer = wallet.answer(url);
    response.writeHead(answer.status, { "content-type": "application/json" });
    response.end(await answer.text());
  });
  await new Promise<void>((listening) => internet.listen(0, "127.0.0.1", listening));
  const { port } = internet.address() as AddressInfo;
  const process_ = spawn("bun", [`${HERE}/bun.fixture.ts`], {
    env: {
      ...process.env,
      STUB_WALLET: `http://127.0.0.1:${port}/`,
      SETTINGS: JSON.stringify(SETTINGS),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const ports = await new Promise<{ shop: number; control: number }>((started, failed) => {
    process_.once("exit", (code) => failed(new Error(`bun stopped with ${code}`)));
    createInterface({ input: process_.stdout }).once("line", (line) => started(JSON.parse(line)));
  });
  const at = (port: number, path: string, body?: unknown) =>
    fetch(`http://127.0.0.1:${port}${path}`, said(body));

  return {
    ask: async (path, body) =>
      (await (await at(ports.shop, path, body)).json()) as Record<string, unknown>,
    reconcile: () => at(ports.control, "/reconcile"),
    rows: async (query) =>
      (await (
        await fetch(`http://127.0.0.1:${ports.control}/rows`, { method: "POST", body: query })
      ).json()) as Rows,
    stop: async () => {
      process_.kill();
      internet.close();
    },
  };
}

const bunIsHere = spawnSync("bun", ["--version"]).status === 0 || process.env.CI !== undefined;

describe.each([
  { name: "Workers with D1", start: onWorkers, runs: true },
  { name: "Bun with SQLite", start: onBun, runs: bunIsHere },
])("the shop on $name", ({ start, runs }) => {
  let host: Host;

  beforeAll(async () => {
    host = runs ? await start() : (undefined as never);
  });

  afterAll(() => host?.stop());

  beforeEach(async () => {
    wallet.issued.length = 0;
    if (runs) {
      for (const table of TABLES) {
        await host.rows(`DELETE FROM ${table}`);
      }
    }
  });

  async function shown(): Promise<{ id: string; invoice: Issued }> {
    const { id } = await host.ask("/orders", { product: "coffee" });
    const payable = await host.ask(`/orders/${id}/invoice`, {});
    const invoice = wallet.issued.at(-1) as Issued;
    expect(payable).toEqual({
      state: "payable",
      what: "coffee",
      invoice: { bolt11: invoice.bolt11, verifyUrl: invoice.verifyUrl },
    });

    return { id: String(id), invoice };
  }

  const standing = () => host.rows("SELECT what, sats, standing FROM takings");

  test.runIf(runs)("takes a paid order from the preimage its page got, once", async () => {
    const { id, invoice } = await shown();
    const again = await host.ask(`/orders/${id}/invoice`, {});
    expect(again).toMatchObject({ invoice: { bolt11: invoice.bolt11 } });

    expect(await host.ask(`/orders/${id}/confirm`, { preimage: invoice.preimage })).toEqual({
      paid: true,
    });
    await host.ask(`/orders/${id}/confirm`, { preimage: invoice.preimage });

    expect(await host.ask(`/orders/${id}/invoice`, {})).toEqual({ state: "paid", what: "coffee" });
    expect(await standing()).toEqual([{ what: "coffee", sats: 21, standing: "paid" }]);
    expect(await host.rows("SELECT id FROM orders WHERE to_deliver = 1")).toEqual([]);
    expect(await host.rows("SELECT * FROM problems")).toEqual([]);
  });

  test.runIf(runs)("finds the payment of a closed page on the next run", async () => {
    const { id, invoice } = await shown();
    await host.reconcile();
    expect(await standing()).toEqual([]);
    invoice.settled = true;
    await host.rows("UPDATE invoices SET checked_at_ms = 0");

    await host.reconcile();

    expect(await standing()).toEqual([{ what: "coffee", sats: 21, standing: "paid" }]);
    expect(await host.ask(`/orders/${id}`)).toEqual({ paid: true });
  });

  test.runIf(runs)("leaves an order unpaid on a forged confirmation", async () => {
    const { id } = await shown();
    const { invoice: another } = await shown();

    for (const forged of [{}, { paid: true }, { preimage: "ff".repeat(32) }, another, null]) {
      expect(await host.ask(`/orders/${id}/confirm`, forged)).toEqual({ paid: false });
    }

    expect(await host.ask(`/orders/${id}`)).toEqual({ paid: false });
    expect(await standing()).toEqual([]);
  });

  test.runIf(runs)(
    "reports a printed QR a phone paid, and finds one it only told the shop of",
    async () => {
      const [proved, told, cheap] = [5_000_000, 5_000_000, 21_000].map((msat) =>
        wallet.issue(msat),
      ) as [Issued, Issued, Issued];
      proved.settled = true;
      cheap.settled = true;
      const phone = ({ bolt11, verifyUrl }: Issued, preimage: string | null) =>
        host.ask("/phone", {
          printedCodeId: PRINTED_CODE_ID,
          bolt11,
          verifyUrl,
          nostrReceiptRequest: null,
          preimage,
        });

      expect(await phone(proved, proved.preimage)).toEqual({ answer: "recorded" });
      expect(await phone(cheap, cheap.preimage)).toEqual({ answer: "refused" });
      await phone(told, null);
      told.settled = true;
      await host.rows("UPDATE invoices SET checked_at_ms = 0");
      await host.reconcile();

      const reported = { what: PRINTED_CODE_ID, sats: 5000, standing: "reported by a phone" };
      expect(await standing()).toEqual([reported, reported]);
      expect(await host.rows("SELECT id FROM orders")).toEqual([]);
    },
  );

  test.runIf(runs)("mints one invoice for two tabs opened at once", async () => {
    const { id } = await host.ask("/orders", { product: "coffee" });

    const tabs = await Promise.all([1, 2, 3].map(() => host.ask(`/orders/${id}/invoice`, {})));

    expect(wallet.issued).toHaveLength(1);
    expect(new Set(tabs.map((tab) => JSON.stringify(tab))).size).toBe(1);
  });

  test.runIf(runs)(
    "keeps both problems of one payment, unresolved and then paid twice",
    async () => {
      const { id, invoice: first } = await shown();
      const longAgo = Math.floor(Date.now() / 1000) - 2 * 24 * 3600;
      await host.rows(`UPDATE invoices SET checked_at_ms = 0, expires_at_secs = ${longAgo}`);
      await host.ask(`/orders/${id}/invoice`, {});
      const second = wallet.issued.at(-1) as Issued;
      first.answers = () => Response.json({ settled: true, preimage: null, pr: first.bolt11 });
      await host.rows("UPDATE invoices SET checked_at_ms = 0");
      await host.reconcile();

      await host.ask(`/orders/${id}/confirm`, { preimage: second.preimage });
      await host.ask(`/orders/${id}/confirm`, { preimage: first.preimage });

      expect(await host.rows("SELECT payment_hash, kind FROM problems ORDER BY kind")).toEqual([
        { payment_hash: first.paymentHash, kind: "paid-twice" },
        { payment_hash: first.paymentHash, kind: "unresolved" },
      ]);
    },
  );

  test.runIf(runs)("takes the pretended payment its README describes", async () => {
    const { id } = await shown();
    const [insert, preimage, remove] = pretending(id);

    await host.rows(insert);
    expect(await host.ask(`/orders/${id}/confirm`, JSON.parse(preimage))).toEqual({ paid: true });
    expect(await host.ask(`/orders/${id}/invoice`, {})).toMatchObject({ state: "paid" });
    expect(await standing()).toEqual([{ what: "coffee", sats: 21, standing: "paid" }]);

    for (const statement of remove.split(";")) {
      await host.rows(statement);
    }
    expect(await standing()).toEqual([]);
    expect(await host.rows("SELECT * FROM invoices")).toEqual([]);
    expect(await host.rows("SELECT * FROM problems")).toEqual([]);
  });

  test.runIf(runs)("sells only what it prices itself", async () => {
    for (const product of ["yacht", "constructor", undefined]) {
      expect(await host.ask("/orders", { product, amount: 1 })).toEqual({ error: "not for sale" });
    }
  });

  test.runIf(runs)("holds nothing its README does not list", async () => {
    const columns = [];
    for (const { name } of await host.rows(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name",
    )) {
      for (const column of await host.rows(`PRAGMA table_info(${name})`)) {
        columns.push(`${name}.${column.name}`);
      }
    }

    expect(listed().filter((name) => name.includes("."))).toEqual(columns.sort());
  });
});

function listed(): string[] {
  const readme = readFileSync(`${HERE}/README.md`, "utf8");

  return [...readme.matchAll(/^\| `([^`]+)` \|/gm)].map((found) => found[1] as string).sort();
}

function pretending(id: string): [string, string, string] {
  const readme = readFileSync(`${HERE}/README.md`, "utf8").replaceAll("ORDER", id);
  const written = (pattern: RegExp) => pattern.exec(readme)?.[1] as string;

  return [written(/"(INSERT [^"]+)"/), written(/curl -d '([^']+)'/), written(/"(DELETE [^"]+)"/)];
}

test.runIf(bunIsHere).each([
  { lightningAddress: "not an address", price: "5000", why: "address-unusable" },
  { lightningAddress: SETTINGS.LIGHTNING_ADDRESS, price: "abc", why: "not-whole-satoshi" },
  { lightningAddress: SETTINGS.LIGHTNING_ADDRESS, price: "5000", why: "unreachable" },
])(
  "prints no code for $lightningAddress and $price sats, $why",
  ({ lightningAddress, price, why }) => {
    const folder = mkdtempSync(join(tmpdir(), "printed-"));

    const printing = spawnSync(
      "bun",
      [resolve(HERE, "print.ts"), "https://shop.example.com", "table-4", price],
      {
        cwd: folder,
        env: { ...process.env, LIGHTNING_ADDRESS: lightningAddress },
        encoding: "utf8",
      },
    );

    expect(printing.stderr).toContain(why);
    expect(printing.status).toBe(1);
    expect(readdirSync(folder)).toEqual([]);
  },
);

test("the shared file names neither host", () => {
  const shared = readFileSync(`${HERE}/main.ts`, "utf8");
  const imported = [...shared.matchAll(/from "([^"]+)"/g)].map((found) => found[1]);

  expect(imported).toEqual(["thunder-bridge", "thunder-bridge/shop"]);
  expect(shared).not.toMatch(/\bBun\b|cloudflare|\bD1|process\.|import\(/i);
});

test("every variable is listed, and none of them is a secret", () => {
  const variables = listed().filter((name) => !name.includes("."));
  const main = readFileSync(`${HERE}/main.ts`, "utf8");
  const settings = /interface Settings \{([^}]*)\}/.exec(main)?.[1] as string;
  const wrangler = JSON.parse(readFileSync(`${HERE}/wrangler.jsonc`, "utf8"));
  const bun = /const \{([^;]*)\} = Bun\.env/.exec(readFileSync(`${HERE}/bun.ts`, "utf8"))?.[1];

  expect([...settings.matchAll(/(\w+):/g)].map((found) => found[1]).sort()).toEqual(variables);
  expect(Object.keys(wrangler.vars).sort()).toEqual(variables);
  expect([...(bun as string).matchAll(/([A-Z_]+)/g)].map((found) => found[1]).sort()).toEqual(
    variables,
  );
  expect(
    listed().filter((name) => /secret|private|seed|preimage|macaroon|nwc/i.test(name)),
  ).toEqual([]);
});

test("the Bun host asks the wallet over a pinned connection, the Workers host says it cannot", () => {
  expect(readFileSync(`${HERE}/bun.ts`, "utf8")).not.toContain("plainFetch");
  expect(readFileSync(`${HERE}/cloudflare.ts`, "utf8")).toContain("plainFetch");
});
