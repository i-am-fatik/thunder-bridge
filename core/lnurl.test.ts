import { expect, test, vi } from "vitest";
import { cannotReleaseAPreimage, namesTheAddress, resolve, toLnurl } from "./lnurl.ts";
import type { WalletFetch } from "./outbound.ts";
import { NoWalletAvailableError } from "./refusal.ts";

vi.mock("node:dns/promises", () => ({ Resolver: everyHostResolvesPublic }));

function everyHostResolvesPublic() {
	return { resolve4: async () => ["93.184.216.34"], resolve6: async () => [], cancel: () => {} };
}

const NOBODY = answering({});

test("a server that answers verify without a preimage is known", () => {
	expect(cannotReleaseAPreimage("zeuspay.com")).toBe(true);
	expect(cannotReleaseAPreimage("ZeusPay.com")).toBe(true);
	expect(cannotReleaseAPreimage("pay.zeusnuts.com")).toBe(true);
	expect(cannotReleaseAPreimage("ecash.love")).toBe(true);
	expect(cannotReleaseAPreimage("coinos.io")).toBe(false);
	expect(cannotReleaseAPreimage("notzeuspay.com")).toBe(false);
});

async function refusedBy(
	walletFetch: WalletFetch,
	addresses: string[],
	amountMsat = 21_000,
): Promise<NoWalletAvailableError> {
	try {
		await resolve(walletFetch, addresses, amountMsat);
	} catch (no: unknown) {
		if (no instanceof NoWalletAvailableError) {
			return no;
		}
		throw no;
	}
	throw new Error(`${addresses.join(", ")} resolved when it should have refused`);
}

test("one of those is refused at resolve rather than left to expire", async () => {
	const refusal = await refusedBy(NOBODY, ["someone@zeuspay.com"]);
	expect(refusal.wallets).toEqual([
		{ address: "someone@zeuspay.com", reason: "cannot-prove-delivery" },
	]);
});

test("each wallet carries why it was skipped", async () => {
	const refusal = await refusedBy(NOBODY, ["not-an-address", "someone@ecash.love"]);
	expect(refusal.wallets).toEqual([
		{ address: "not-an-address", reason: "address-unusable" },
		{ address: "someone@ecash.love", reason: "cannot-prove-delivery" },
	]);
});

test("a private host in an address is refused before anything is fetched", async () => {
	const refusal = await refusedBy(NOBODY, ["someone@localhost", "someone@169.254.169.254"]);
	expect(refusal.wallets.map((wallet) => wallet.reason)).toEqual([
		"address-unusable",
		"address-unusable",
	]);
});

test("an address cannot smuggle a path of its own into the well-known URL", async () => {
	const smuggled = [
		"a/../../admin@lnurl.example.com",
		"a/../../../metrics@lnurl.example.com",
		"x?leak=1@lnurl.example.com",
		"x#fragment@lnurl.example.com",
		"..@lnurl.example.com",
		"someone@lnurl.example.com/evil",
		"someone@lnurl.example.com?leak=1",
		"someone@lnurl.example.com#fragment",
	];
	const refusal = await refusedBy(NOBODY, smuggled);

	expect(refusal.wallets).toEqual(
		smuggled.map((address) => ({ address, reason: "address-unusable" })),
	);
});

test("the shapes a real lightning address takes are still read", async () => {
	const seen: string[] = [];
	await refusedBy(answering(servedBy(), seen), [
		"sats.pay_1-x@coinos.io",
		"MixedCase@coinos.io",
		"someone@wallet.io:8443",
	]);

	expect(seen).toEqual([
		"https://coinos.io/.well-known/lnurlp/sats.pay_1-x",
		"https://coinos.io/.well-known/lnurlp/MixedCase",
		"https://wallet.io:8443/.well-known/lnurlp/someone",
	]);
});

const WELL_KNOWN = "https://coinos.io/.well-known/lnurlp/charter";
const CALLBACK = "https://coinos.io/api/lnurl/3c14fd5d-8e25-4bd2-86d6-2dc0965e1ac5";
const PROOF_URL = "https://coinos.io/api/lnurl/verify/33bb39d0-e170-4207-a24f-047a1663ac62";
const METADATA =
	'[["text/plain","Paying charter@coinos.io"],["text/identifier","charter@coinos.io"]]';
const ISSUED_INVOICE =
	"lnbc210n1p4xuft9sp5yltzwvshnfujcwt6gvrwtxttgyp90766g6q33z4zt60k9eeqw3mspp5zyxunh4dd0mpptmq23dpqyfzu6p0gl4zzzekdczrmwjnj0jfqu7qhp5vq6e2dhqtvmm375umz70kg84peq3dvjdpdetg7yjgr2arq9ydvnqxq9z0rgqcqpnrzjqt9dfmzv3vxu93crtgvf37teerr3dx7l7a8qrttv57h2t8v9ck0gkrvumyqqh5cqqyqqqqqqqqqq3wcqjq9qxpqysgqjlcdljhwzcprcx0wz9gxdsjjjszd0fqvmxv8zxwa2u75vpqk8r8s434yl4s4qu3kzkwkhvwrkq5a9khusallkugppjpghwlsd4kffuqpakddlx";

function answering(routes: Record<string, unknown>, seen: string[] = []): WalletFetch {
	return async (url) => {
		seen.push(url);
		return url in routes ? Response.json(routes[url]) : new Response("no route", { status: 404 });
	};
}

function servedBy(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
	return {
		[WELL_KNOWN]: {
			tag: "payRequest",
			callback: CALLBACK,
			metadata: METADATA,
			minSendable: 1_000,
			maxSendable: 100_000_000,
		},
		[PROOF_URL]: { status: "OK", settled: false, preimage: null, pr: ISSUED_INVOICE },
		...overrides,
	};
}

test("the wallets are tried in order and the first one that answers wins", async () => {
	const walletFetch = answering({
		...servedBy(),
		[`${CALLBACK}?amount=21000`]: {
			pr: ISSUED_INVOICE,
			verify: PROOF_URL,
		},
	});
	const resolved = await resolve(
		walletFetch,
		["offline@coinos.io", "charter@coinos.io", "never@coinos.io"],
		21_000,
	);
	expect(resolved.address).toBe("charter@coinos.io");
	expect(resolved.verifyUrl).toBe(PROOF_URL);
});

const MALFORMED = "https://coinos.io/.well-known/lnurlp/malformed";
const MALFORMED_CALLBACK = "https://coinos.io/api/lnurl/malformed";
const MALFORMED_INVOICE = `${MALFORMED_CALLBACK}?amount=21000`;
const WELL_FORMED = {
	tag: "payRequest",
	callback: MALFORMED_CALLBACK,
	metadata: METADATA.replaceAll("charter", "malformed"),
	minSendable: 1_000,
	maxSendable: 100_000_000,
};

test.each([
	["null for its address", { [MALFORMED]: null }],
	["a number for its callback", { [MALFORMED]: { ...WELL_FORMED, callback: 5 } }],
	["null for an invoice", { [MALFORMED]: WELL_FORMED, [MALFORMED_INVOICE]: null }],
	[
		"a number for an invoice",
		{ [MALFORMED]: WELL_FORMED, [MALFORMED_INVOICE]: { pr: 7, verify: PROOF_URL } },
	],
])("a wallet that serves %s is passed over for the next one", async (_, malformed) => {
	const walletFetch = answering({
		...servedBy(),
		...malformed,
		[`${CALLBACK}?amount=21000`]: { pr: ISSUED_INVOICE, verify: PROOF_URL },
	});

	const resolved = await resolve(walletFetch, ["malformed@coinos.io", "charter@coinos.io"], 21_000);

	expect(resolved.address).toBe("charter@coinos.io");
});

test("a wallet that answers nothing is unreachable, not the payer's mistake", async () => {
	const walletFetch = answering({});
	const refusal = await refusedBy(walletFetch, ["charter@coinos.io"]);
	expect(refusal.wallets).toEqual([{ address: "charter@coinos.io", reason: "unreachable" }]);
});

test("an amount the wallet will not take is its own reason", async () => {
	const walletFetch = answering(
		servedBy({
			[WELL_KNOWN]: {
				tag: "payRequest",
				callback: CALLBACK,
				metadata: METADATA,
				minSendable: 1_000,
				maxSendable: 5_000,
			},
		}),
	);
	const refusal = await refusedBy(walletFetch, ["charter@coinos.io"]);
	expect(refusal.wallets).toEqual([
		{ address: "charter@coinos.io", reason: "amount-not-accepted" },
	]);
});

function servingMetadata(metadata: string, seen: string[] = []): WalletFetch {
	return answering(
		{
			...servedBy({
				[WELL_KNOWN]: {
					tag: "payRequest",
					callback: CALLBACK,
					metadata,
					minSendable: 1_000,
					maxSendable: 100_000_000,
				},
			}),
			[`${CALLBACK}?amount=21000`]: { pr: ISSUED_INVOICE, verify: PROOF_URL },
		},
		seen,
	);
}

test("an invoice that does not match the metadata is refused, not minted", async () => {
	const walletFetch = servingMetadata(
		'[["text/plain","Paying somebody else"],["text/identifier","charter@coinos.io"]]',
	);
	const refusal = await refusedBy(walletFetch, ["charter@coinos.io"]);
	expect(refusal.wallets).toEqual([{ address: "charter@coinos.io", reason: "invoice-refused" }]);
});

test("metadata naming another account is refused before an invoice is asked for", async () => {
	const seen: string[] = [];
	const walletFetch = servingMetadata('[["text/identifier","mallory@coinos.io"]]', seen);
	const refusal = await refusedBy(walletFetch, ["charter@coinos.io"]);
	expect(refusal.wallets).toEqual([
		{ address: "charter@coinos.io", reason: "cannot-prove-delivery" },
	]);
	expect(seen).toEqual([WELL_KNOWN]);
});

test("metadata naming nobody is refused", async () => {
	const walletFetch = servingMetadata('[["text/plain","Paying charter"]]');
	const refusal = await refusedBy(walletFetch, ["charter@coinos.io"]);
	expect(refusal.wallets).toEqual([
		{ address: "charter@coinos.io", reason: "cannot-prove-delivery" },
	]);
});

test("the address is matched whatever its case, and as text/email too", () => {
	expect(namesTheAddress('[["text/email","Charter@Coinos.io"]]', "charter@coinos.io")).toBe(true);
	expect(namesTheAddress('[["text/plain","charter@coinos.io"]]', "charter@coinos.io")).toBe(false);
	expect(namesTheAddress("not json", "charter@coinos.io")).toBe(false);
	expect(namesTheAddress(undefined, "charter@coinos.io")).toBe(false);
});

test("an endpoint bech32-encodes to the LNURL string LUD-01 spells out", () => {
	const url =
		"https://service.com/api?q=3fc3645b439ce8e7f2553a69e5267081d96dcd340693afabe04be7b0ccd178df";

	expect(toLnurl(url)).toBe(
		"LNURL1DP68GURN8GHJ7UM9WFMXJCM99E3K7MF0V9CXJ0M385EKVCENXC6R2C35XVUKXEFCV5MKVV34X5EKZD3EV56NYD3HXQURZEPEXEJXXEPNXSCRVWFNV9NXZCN9XQ6XYEFHVGCXXCMYXYMNSERXFQ5FNS",
	);
});

test("a trigger endpoint of ours encodes and stays one case, as a QR needs", () => {
	const encoded = toLnurl("https://agora.gripe/tip");

	expect(encoded.startsWith("LNURL1")).toBe(true);
	expect(encoded).toBe(encoded.toUpperCase());
});

test("something that is not an http url is refused rather than encoded into a dead QR", () => {
	expect(() => toLnurl("agora.gripe/tip")).toThrow(/not an http or https URL/);
	expect(() => toLnurl("lnurlp://agora.gripe/tip")).toThrow(/not an http or https URL/);
});
