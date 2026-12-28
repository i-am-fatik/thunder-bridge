import type { Miniflare } from "miniflare";
import { afterEach, expect, test } from "vitest";

import { decodeInvoice } from "../core/bolt11.ts";
import { sha256Hex } from "../core/sha256.ts";
import { bolt11 } from "../sdk/test/encode.ts";
import { type Internet, inWorkers } from "./workers.ts";

const ADDRESS = "shop@wallet.example.com";
const VERIFY = "https://wallet.example.com/verify/1";
const METADATA = JSON.stringify([["text/identifier", ADDRESS]]);
const INVOICE = bolt11({
	paymentHash: "ab".repeat(32),
	amountMsat: 21_000,
	descriptionHash: sha256Hex(METADATA),
});

let running: Miniflare | undefined;

afterEach(async () => {
	await running?.dispose();
	running = undefined;
});

const wallet: Internet = (request) => {
	const { pathname } = new URL(request.url);
	if (pathname === "/.well-known/lnurlp/shop") {
		return Response.json({
			tag: "payRequest",
			callback: "https://wallet.example.com/pay",
			metadata: METADATA,
			minSendable: 1000,
			maxSendable: 1_000_000,
		});
	}
	return Response.json(
		pathname === "/pay"
			? { pr: INVOICE, verify: VERIFY }
			: { settled: false, preimage: null, pr: INVOICE },
	);
};

async function asked(path: string): Promise<Record<string, unknown>> {
	running = await inWorkers("tools/fixtures/minting-worker.ts", wallet);
	const answer = await running.dispatchFetch(`https://shop.example.com${path}`);

	return (await answer.json()) as Record<string, unknown>;
}

test("a shop on Workers that chooses plain fetching mints exactly what it asked for", async () => {
	const minted = await asked("/plain");

	expect(decodeInvoice(minted.bolt11 as string).amountMsat).toBe(21_000);
	expect(minted.address).toBe(ADDRESS);
	expect(minted.verifyUrl).toBe(VERIFY);
});

test("a shop on Workers that chose plain fetching reaches the wallet with a question", async () => {
	const answer = await asked(`/ask?at=${encodeURIComponent(VERIFY)}`);

	expect(answer).toEqual({ settled: false, preimage: null, invoice: INVOICE });
});

test("a shop on Workers that did not choose is told which choice there is", async () => {
	const refused = await asked("/pinned");

	expect(refused.refused).toContain("PlainFetchNeededError");
	expect(refused.refused).toContain("plainFetch");
});
