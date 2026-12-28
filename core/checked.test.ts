import { expect, test, vi } from "vitest";
import { bolt11 } from "../sdk/test/encode.ts";
import { askVerify, mintChecked } from "./lnurl.ts";
import type { WalletFetch } from "./outbound.ts";
import { sha256Hex } from "./sha256.ts";

vi.mock("node:dns/promises", () => ({ Resolver: everyHostResolvesPublic }));

function everyHostResolvesPublic() {
	return { resolve4: async () => ["93.184.216.34"], resolve6: async () => [], cancel: () => {} };
}

const ADDRESS = "shop@wallet.example.com";
const VERIFY = "https://wallet.example.com/verify/1";
const METADATA = JSON.stringify([["text/identifier", ADDRESS]]);
const REQUEST = '{"kind":9734}';

function invoiceFor(committed: string, amountMsat = 21_000): string {
	return bolt11({
		paymentHash: "ab".repeat(32),
		amountMsat,
		descriptionHash: sha256Hex(committed),
	});
}

function wallet(served: {
	verifyUrl?: string;
	pr?: string;
	verify?: unknown;
	nostr?: boolean;
	seen?: string[];
}): WalletFetch {
	const pr = served.pr ?? invoiceFor(METADATA);
	return async (url) => {
		served.seen?.push(url);
		if (url.includes("/.well-known/")) {
			return Response.json({
				tag: "payRequest",
				callback: "https://wallet.example.com/pay",
				metadata: METADATA,
				minSendable: 1000,
				maxSendable: 1_000_000,
				...(served.nostr ? { allowsNostr: true, nostrPubkey: "cd".repeat(32) } : {}),
			});
		}
		if (url.includes("/pay?")) {
			return Response.json({ pr, verify: served.verifyUrl ?? VERIFY });
		}
		return Response.json(served.verify ?? { settled: false, preimage: null, pr });
	};
}

function mint(walletFetch: WalletFetch, nostrReceiptRequest: string | null = null) {
	return mintChecked(walletFetch, ADDRESS, 21_000, nostrReceiptRequest, AbortSignal.timeout(5000));
}

test("an invoice its own wallet names as unpaid is handed over with its callback", async () => {
	const bound = await mint(wallet({}));

	expect(bound.callback).toBe("https://wallet.example.com/pay");
	expect(bound.verifyUrl).toBe(VERIFY);
	expect(bound.walletKey).toBeNull();
});

test("a verify address on another origin fails the mint, and that origin is never asked", async () => {
	const seen: string[] = [];

	await expect(
		mint(wallet({ verifyUrl: "https://elsewhere.example.com/verify/1", seen })),
	).rejects.toThrow("another origin");
	expect(seen.some((url) => url.includes("elsewhere"))).toBe(false);
});

test("a verify address that answers for another invoice fails the mint", async () => {
	const other = invoiceFor("another");

	await expect(mint(wallet({ verify: { settled: false, pr: other } }))).rejects.toThrow(
		"verifies another invoice",
	);
});

test("an invoice somebody already paid fails the mint", async () => {
	const pr = invoiceFor(METADATA);

	await expect(mint(wallet({ pr, verify: { settled: true, pr } }))).rejects.toThrow("not unpaid");
});

test("a wallet that publishes receipts is sent the request and has to commit to it", async () => {
	const seen: string[] = [];
	const bound = await mint(wallet({ nostr: true, pr: invoiceFor(REQUEST), seen }), REQUEST);

	expect(bound.walletKey).toBe("cd".repeat(32));
	expect(bound.nostrReceiptRequest).toBe(REQUEST);
	expect(new URL(seen[1] as string).searchParams.get("nostr")).toBe(REQUEST);
});

test("an invoice that does not commit to the receipt request is refused", async () => {
	await expect(mint(wallet({ nostr: true }), REQUEST)).rejects.toThrow("receipt request");
});

test("a wallet without receipts is asked as before, whatever request there was", async () => {
	const seen: string[] = [];
	const bound = await mint(wallet({ seen }), REQUEST);

	expect(bound.nostrReceiptRequest).toBeNull();
	expect(seen[1]).toBe("https://wallet.example.com/pay?amount=21000");
});

test("an error body served with a 200 is not read as unpaid", async () => {
	const answer = await askVerify(async () => Response.json({ status: "ERROR" }), VERIFY);

	expect(answer).toEqual({ settled: null, preimage: null, invoice: null });
});
