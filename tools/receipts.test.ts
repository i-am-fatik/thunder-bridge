import type { Miniflare } from "miniflare";
import { afterEach, expect, test } from "vitest";

import { nostrReceiptRequestFor } from "../sdk/src/receipt.ts";
import { aKey, aReceipt, StubRelays, StubWallet } from "../sdk/test/stubs.ts";
import { inWorkers } from "./workers.ts";

const RELAYS = ["wss://one.example.com", "wss://two.example.com", "wss://three.example.com"];

let running: Miniflare | undefined;

afterEach(async () => {
	await running?.dispose();
	running = undefined;
});

test("a scheduled run on Workers finds a sale by the receipt one of three relays holds", async () => {
	const wallet = new StubWallet();
	const relays = new StubRelays();
	const signer = aKey();
	const shop = { shopId: aKey().key, relays: RELAYS };
	wallet.walletKey = signer.key;
	const request = nostrReceiptRequestFor(shop, 21_000, "c0de4");
	const invoice = wallet.issue(21_000, request);
	relays.publish("two.example.com", aReceipt(signer.secret, shop.shopId, invoice, request));

	running = await inWorkers(
		"tools/fixtures/reconciling-worker.ts",
		({ url }) => wallet.answer(url),
		{
			relays: (relay, frame) => {
				const [, name, filter] = JSON.parse(frame);
				const held = relays.answer(new URL(relay).host, filter);

				return [...held.map((event) => ["EVENT", name, event]), ["EOSE", name]].map((said) =>
					JSON.stringify(said),
				);
			},
			bindings: { SHOP_ID: shop.shopId, RELAYS: RELAYS.join(" ") },
		},
	);
	const reconciled = await (await running.dispatchFetch("https://shop.example.com/")).json();

	expect(reconciled).toEqual({ sales: ["c0de4"], read: expect.arrayContaining(RELAYS) });
});
