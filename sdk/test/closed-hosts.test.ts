import { Resolver } from "node:dns/promises";

import { afterEach, expect, it, vi } from "vitest";

import { sats } from "../src/amount";
import { watchInvoice } from "../src/page";
import { randomShopId } from "../src/receipt";
import { aShop } from "./shop-harness";
import { aKey, type Issued, StubRelays } from "./stubs";

const WALLET = "wallet.example.com";
const RELAYS = ["one.example.com", "two.example.com", "three.example.com"];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("takes a payment while every host but the wallet and the relays is closed", async () => {
  const reached = new Set<string>();
  const relays = new StubRelays();
  const { shop, wallet, delivered } = aShop({
    nostrReceipts: { shopId: randomShopId(), relays: RELAYS.map((host) => `wss://${host}`) },
  });
  wallet.walletKey = aKey().key;
  vi.spyOn(Resolver.prototype, "resolve4").mockImplementation(async (host: string) => {
    reached.add(host);
    return host === WALLET ? ["93.184.216.34"] : [];
  });
  vi.spyOn(Resolver.prototype, "resolve6").mockResolvedValue([]);
  vi.stubGlobal("fetch", async (url: string) => {
    const { host } = new URL(url);
    reached.add(host);
    if (host !== WALLET) throw new TypeError("nothing answers there");
    return wallet.answer(url);
  });
  vi.stubGlobal("WebSocket", relays.socket());

  const order = await shop.createOrder(sats(21), "coffee");
  const payable = await shop.requestInvoice(order);
  if (payable.state !== "payable") throw new Error(`the order is ${payable.state}`);
  (wallet.issued[0] as Issued).settled = true;
  const watched = await watchInvoice(payable.invoice);
  if (watched.state !== "paid") throw new Error(`the page saw ${watched.state}`);

  expect(await shop.confirmPayment(order, watched.preimage)).toBe(true);
  await shop.reconcile();

  expect(delivered).toEqual([order]);
  expect([...reached]).toEqual([WALLET]);
  expect(new Set(relays.asked.map(({ relay }) => new URL(relay).host))).toEqual(new Set(RELAYS));
});
