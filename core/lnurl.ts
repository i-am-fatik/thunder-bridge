import {
	BECH32_CHARSET,
	bech32Polymod,
	decodeInvoice,
	expandedHrp,
	preimageMatchesHash,
} from "./bolt11.ts";
import { ask, BODY_LIMIT_BYTES, type Send, type Sent } from "./outbound.ts";
import {
	NoWalletAvailable,
	PlainFetchNeededError,
	SellerWalletError,
	type WalletFailure,
} from "./refusal.ts";
import { sha256Hex } from "./sha256.ts";
import { publicHttps, sameOrigin } from "./url.ts";

export const VERIFY_WITHOUT_PREIMAGE = ["zeuspay.com", "zeusnuts.com", "ecash.love"];
const NAMES_AN_ADDRESS = ["text/identifier", "text/email"];
const CHECKSUM_SLOTS = [0, 1, 2, 3, 4, 5];
const LNURL_HRP = "lnurl";

export const RESOLVE_TIMEOUT_MS = 30_000;

/** An invoice a lightning address issued, with everything needed to watch and to prove it */
export type Resolved = {
	address: string;
	bolt11: string;
	verifyUrl: string;
	paymentHash: string;
	expiresAt: number;
};

/** An invoice with everything needed to check it before a payer sees it */
export type Bound = Resolved & {
	callback: string;
	walletKey: string | null;
	nostrReceiptRequest: string | null;
};

/** What a verify address said, with settled null when it did not clearly say either way */
export type VerifyAnswer = {
	settled: boolean | null;
	preimage: string | null;
	invoice: string | null;
};

type Issued = {
	paymentHash: string;
	descriptionHash: string | null;
	amountMsat: number | null;
	expiresAt: number;
};

export type Quote = {
	address: string;
	minMsat: number;
	maxMsat: number;
	metadata: string;
};

export type Served<T> = { won: T; refusals: WalletFailure[] };

export type PayRequest = {
	tag: string;
	callback: string;
	metadata: string;
	minSendable: number;
	maxSendable: number;
	allowsNostr?: boolean;
	nostrPubkey?: string;
};

type Probed = { address: string; pay: PayRequest };

export type CallbackInvoice = { pr: string; verify?: string | null };

type Verification = { settled: boolean; preimage?: string | null };

export type Settlement = {
	preimage: string | null;
	pace: number | null;
	ceiling: number | null;
};

const NAMES_ONE_ACCOUNT = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const NOSTR_KEY = /^[0-9a-f]{64}$/;
const MIN_PACE_SECS = 1;
const MAX_PACE_SECS = 3600;
const MIN_PER_SECOND = 0.01;
const MAX_PER_SECOND = 100;

export async function resolve(
	send: Send,
	addresses: string[],
	amountMsat: number,
): Promise<Resolved> {
	const served = await firstThatServes(addresses, (address, deadline) =>
		resolveAddress(send, address, amountMsat, deadline),
	);

	return served.won;
}

export async function quote(
	send: Send,
	addresses: string[],
	amountMsat: number,
): Promise<Served<Quote>> {
	const served = await firstThatServes(addresses, (address, deadline) =>
		probe(send, address, amountMsat, deadline),
	);
	const { address, pay } = served.won;

	return {
		won: {
			address,
			minMsat: pay.minSendable,
			maxMsat: pay.maxSendable,
			metadata: pay.metadata,
		},
		refusals: served.refusals,
	};
}

async function firstThatServes<T>(
	addresses: string[],
	attempt: (address: string, deadline: AbortSignal) => Promise<T>,
): Promise<Served<T>> {
	const deadline = AbortSignal.timeout(RESOLVE_TIMEOUT_MS);
	const refusals: WalletFailure[] = [];

	for (const address of addresses) {
		if (deadline.aborted) {
			break;
		}
		try {
			return { won: await attempt(address, deadline), refusals };
		} catch (refusal: unknown) {
			if (!(refusal instanceof SellerWalletError)) {
				throw refusal;
			}
			console.warn(`wallet ${address} refused, ${refusal.reason}: ${refusal.message}`);
			refusals.push({ address, reason: refusal.reason });
		}
	}
	throw new NoWalletAvailable(refusals);
}

async function probe(
	send: Send,
	address: string,
	amountMsat: number,
	deadline: AbortSignal,
): Promise<Probed> {
	const pay = await payRequestOf(send, address, deadline);
	refuseUnlessItTakes(address, pay, amountMsat);

	return { address, pay };
}

export async function payRequestOf(
	send: Send,
	address: string,
	deadline: AbortSignal,
): Promise<PayRequest> {
	return answered<PayRequest>(send, payRequestUrl(address), deadline);
}

/** Where an address serves its payRequest, refusing one that can never prove a payment */
export function payRequestUrl(address: string): string {
	const [user, domain] = splitAddress(address);
	if (cannotReleaseAPreimage(domain)) {
		throw new SellerWalletError("cannot-prove-delivery", `${address} never releases a preimage`);
	}

	return `https://${domain}/.well-known/lnurlp/${user}`;
}

export function refuseUnlessItTakes(address: string, pay: PayRequest, amountMsat: number): void {
	if (pay.tag !== "payRequest" || !pay.callback) {
		throw new SellerWalletError("unreachable", `${address} answered with no payRequest`);
	}
	if (!namesTheAddress(pay.metadata, address)) {
		throw new SellerWalletError(
			"cannot-prove-delivery",
			`${address} serves metadata that does not name it, so no invoice binds to it`,
		);
	}
	if (amountMsat < pay.minSendable || amountMsat > pay.maxSendable) {
		throw new SellerWalletError(
			"amount-not-accepted",
			`${address} takes [${pay.minSendable}, ${pay.maxSendable}] msat, not ${amountMsat}`,
		);
	}
}

/** The key this wallet signs its receipts with, null when it publishes none */
export function walletKeyOf(pay: PayRequest): string | null {
	return pay.allowsNostr === true && NOSTR_KEY.test(pay.nostrPubkey ?? "")
		? (pay.nostrPubkey as string)
		: null;
}

async function resolveAddress(
	send: Send,
	address: string,
	amountMsat: number,
	deadline: AbortSignal,
): Promise<Resolved> {
	const {
		address: from,
		bolt11,
		verifyUrl,
		paymentHash,
		expiresAt,
	} = await mintBound(send, address, amountMsat, null, deadline);

	return { address: from, bolt11, verifyUrl, paymentHash, expiresAt };
}

async function mintBound(
	send: Send,
	address: string,
	amountMsat: number,
	nostrReceiptRequest: string | null,
	deadline: AbortSignal,
): Promise<Bound> {
	const { pay } = await probe(send, address, amountMsat, deadline);
	const asked = walletKeyOf(pay) === null ? null : nostrReceiptRequest;
	const invoice = await answered<CallbackInvoice>(
		send,
		callbackFor(pay, amountMsat, asked),
		deadline,
	);

	return bindInvoice(address, pay, invoice, amountMsat, asked);
}

export function callbackFor(
	pay: PayRequest,
	amountMsat: number,
	nostrReceiptRequest: string | null,
): string {
	const plain = withAmount(pay.callback, amountMsat);

	return nostrReceiptRequest === null
		? plain
		: `${plain}&nostr=${encodeURIComponent(nostrReceiptRequest)}`;
}

/** Hold an invoice against the payRequest it came from, and against the receipt request it was asked with */
export function bindInvoice(
	address: string,
	pay: PayRequest,
	invoice: CallbackInvoice,
	amountMsat: number,
	nostrReceiptRequest: string | null,
): Bound {
	if (!invoice.pr) {
		throw new SellerWalletError("unreachable", `${address} returned no invoice`);
	}
	if (!invoice.verify || !publicHttps(invoice.verify)) {
		throw new SellerWalletError(
			"cannot-prove-delivery",
			`${address} publishes no usable LUD-21 verify URL`,
		);
	}

	const issued = decodeIssued(address, invoice.pr);
	if (issued.amountMsat !== amountMsat) {
		throw new SellerWalletError(
			"invoice-refused",
			`${address} issued an invoice for ${issued.amountMsat} msat, not ${amountMsat}`,
		);
	}
	if (issued.descriptionHash !== sha256Hex(nostrReceiptRequest ?? pay.metadata)) {
		throw new SellerWalletError(
			"invoice-refused",
			`${address} does not bind its invoice to the ${nostrReceiptRequest === null ? "metadata it serves" : "receipt request it was sent"}`,
		);
	}

	return {
		address,
		bolt11: invoice.pr,
		verifyUrl: invoice.verify,
		paymentHash: issued.paymentHash,
		expiresAt: issued.expiresAt,
		callback: pay.callback,
		walletKey: walletKeyOf(pay),
		nostrReceiptRequest,
	};
}

/**
 * Mint an invoice and ask its verify address about it before anybody is shown it,
 * so one that could never be proved, or is paid already, is refused here
 */
export async function mintChecked(
	send: Send,
	address: string,
	amountMsat: number,
	nostrReceiptRequest: string | null,
	deadline: AbortSignal,
): Promise<Bound> {
	const bound = await mintBound(send, address, amountMsat, nostrReceiptRequest, deadline);
	refuseForeignVerify(bound);
	refuseUnlessOpen(
		bound,
		await askVerify(send, bound.verifyUrl, deadline).catch((cause: unknown) => {
			throw plainFetchNeededOr(cause);
		}),
	);

	return bound;
}

export function refuseForeignVerify({ address, verifyUrl, callback }: Bound): void {
	if (!sameOrigin(verifyUrl, callback)) {
		throw new SellerWalletError(
			"cannot-prove-delivery",
			`${address} points its verify URL at another origin than its callback`,
		);
	}
}

export function refuseUnlessOpen({ address, bolt11 }: Bound, answer: VerifyAnswer): void {
	if (!namesInvoice(answer, bolt11)) {
		throw new SellerWalletError("cannot-prove-delivery", `${address} verifies another invoice`);
	}
	if (answer.settled !== false) {
		throw new SellerWalletError(
			"invoice-refused",
			`${address} issued an invoice that is not unpaid`,
		);
	}
}

export function namesInvoice(answer: VerifyAnswer, bolt11: string): boolean {
	return answer.invoice?.toLowerCase() === bolt11.toLowerCase();
}

async function answered<T>(send: Send, url: string, deadline: AbortSignal): Promise<T> {
	try {
		return await fetchJson<T>(send, url, deadline);
	} catch (cause: unknown) {
		throw plainFetchNeededOr(cause);
	}
}

function plainFetchNeededOr(cause: unknown): Error {
	return cause instanceof PlainFetchNeededError
		? cause
		: new SellerWalletError("unreachable", String(cause));
}

function decodeIssued(address: string, bolt11: string): Issued {
	const { paymentHash, descriptionHash, amountMsat, expiresAt } = decodeInvoice(bolt11);
	if (paymentHash === null || expiresAt === null) {
		throw new SellerWalletError("invoice-refused", `${address} issued an invoice we cannot decode`);
	}

	return { paymentHash, descriptionHash, amountMsat, expiresAt };
}

export async function checkSettled(
	send: Send,
	verifyUrl: string,
	paymentHash: string,
): Promise<Settlement> {
	const answer = await answeredJson<Verification>(send, verifyUrl, { staysOnOrigin: true });
	const asked = {
		pace: paceAskedFor(answer.headers),
		ceiling: ceilingAskedFor(answer.headers),
	};
	if (!answer.said.settled || !answer.said.preimage) {
		return { preimage: null, ...asked };
	}
	if (!preimageMatchesHash(answer.said.preimage, paymentHash)) {
		throw new Error(`verify returned a preimage that does not hash to ${paymentHash}`);
	}

	return { preimage: answer.said.preimage, ...asked };
}

/** Ask a verify address and keep what it said apart from what it left unsaid */
export async function askVerify(
	send: Send,
	verifyUrl: string,
	deadline?: AbortSignal,
): Promise<VerifyAnswer> {
	const { said } = await answeredJson<unknown>(send, verifyUrl, { staysOnOrigin: true, deadline });

	return readVerify(said);
}

export function readVerify(said: unknown): VerifyAnswer {
	const { settled, preimage, pr } = Object(said) as Record<string, unknown>;

	return {
		settled: typeof settled === "boolean" ? settled : null,
		preimage: typeof preimage === "string" ? preimage : null,
		invoice: typeof pr === "string" ? pr : null,
	};
}

export async function speaksVerify(send: Send, url: string): Promise<boolean> {
	try {
		const answer = await answeredJson<Verification>(send, url, { staysOnOrigin: true });

		return typeof answer.said.settled === "boolean";
	} catch {
		return false;
	}
}

function paceAskedFor(headers: Headers): number | null {
	const asked = /max-age\s*=\s*(\d+)/i.exec(headers.get("cache-control") ?? "");
	if (!asked) {
		return null;
	}

	return Math.min(Math.max(Number(asked[1]), MIN_PACE_SECS), MAX_PACE_SECS);
}

function ceilingAskedFor(headers: Headers): number | null {
	const asked = /^\s*(\d+)\s*(?:;\s*w\s*=\s*(\d+))?/i.exec(headers.get("ratelimit-limit") ?? "");
	if (!asked) {
		return null;
	}

	const perWindow = Number(asked[1]);
	const window = asked[2] === undefined ? 1 : Number(asked[2]);
	if (perWindow === 0 || window === 0) {
		return null;
	}

	return Math.min(Math.max(perWindow / window, MIN_PER_SECOND), MAX_PER_SECOND);
}

export function namesTheAddress(metadata: unknown, address: string): boolean {
	if (typeof metadata !== "string") {
		return false;
	}
	try {
		const entries: unknown = JSON.parse(metadata);

		return (
			Array.isArray(entries) &&
			entries.some(
				(entry: unknown) =>
					Array.isArray(entry) &&
					NAMES_AN_ADDRESS.includes(entry[0]) &&
					typeof entry[1] === "string" &&
					entry[1].toLowerCase() === address.toLowerCase(),
			)
		);
	} catch {
		return false;
	}
}

export function cannotReleaseAPreimage(host: string): boolean {
	const lowered = host.toLowerCase();
	return VERIFY_WITHOUT_PREIMAGE.some(
		(known) => lowered === known || lowered.endsWith(`.${known}`),
	);
}

/**
 * Bech32-encode a pay endpoint as the `LNURL1` string LUD-01 defines, uppercase
 * because that is the form it asks a QR to carry. An onion endpoint is http
 * rather than https, which LUD-17 spells out, so both are taken here
 */
export function toLnurl(endpoint: string): string {
	const scheme = parsedScheme(endpoint);
	if (scheme !== "https:" && scheme !== "http:") {
		throw new Error(`${endpoint} is not an http or https URL`);
	}

	const words = toWords(new TextEncoder().encode(endpoint));
	const data = [...words, ...checksumWords(LNURL_HRP, words)];

	return `${LNURL_HRP}1${data.map((word) => BECH32_CHARSET[word]).join("")}`.toUpperCase();
}

function parsedScheme(endpoint: string): string | null {
	try {
		return new URL(endpoint).protocol;
	} catch {
		return null;
	}
}

function toWords(bytes: Uint8Array): number[] {
	const words: number[] = [];
	let accumulator = 0;
	let bits = 0;

	for (const byte of bytes) {
		accumulator = (accumulator << 8) | byte;
		bits += 8;
		while (bits >= 5) {
			bits -= 5;
			words.push((accumulator >> bits) & 31);
		}
	}
	if (bits > 0) {
		words.push((accumulator << (5 - bits)) & 31);
	}

	return words;
}

function checksumWords(hrp: string, words: number[]): number[] {
	const values = [...expandedHrp(hrp), ...words, ...CHECKSUM_SLOTS.map(() => 0)];
	const polymod = bech32Polymod(values) ^ 1;

	return CHECKSUM_SLOTS.map((slot) => (polymod >> (5 * (5 - slot))) & 31);
}

function withAmount(callback: string, amountMsat: number): string {
	const separator = callback.includes("?") ? "&" : "?";
	return `${callback}${separator}amount=${amountMsat}`;
}

function splitAddress(address: string): [string, string] {
	const [user, domain, ...rest] = address.split("@");
	if (
		!user ||
		!domain ||
		rest.length > 0 ||
		!NAMES_ONE_ACCOUNT.test(user) ||
		!isNothingButAHost(domain) ||
		!publicHttps(`https://${domain}/`)
	) {
		throw new SellerWalletError("address-unusable", `${address} is not a usable lightning address`);
	}
	return [user, domain];
}

function isNothingButAHost(domain: string): boolean {
	try {
		const parsed = new URL(`https://${domain}/`);
		return (
			parsed.host === domain.toLowerCase() &&
			parsed.pathname === "/" &&
			parsed.search === "" &&
			parsed.hash === ""
		);
	} catch {
		return false;
	}
}

async function fetchJson<T>(send: Send, url: string, deadline?: AbortSignal): Promise<T> {
	return (await answeredJson<T>(send, url, { deadline })).said;
}

async function answeredJson<T>(
	send: Send,
	url: string,
	sent: Pick<Sent, "deadline" | "staysOnOrigin">,
): Promise<{ said: T; headers: Headers }> {
	const answer = await ask(send, url, { headers: { accept: "application/json" }, ...sent });
	if (!answer.ok) {
		throw new Error(`${url} answered ${answer.status}`);
	}
	if (answer.truncated) {
		throw new Error(`${url} answered with more than the ${BODY_LIMIT_BYTES} bytes we read`);
	}

	return { said: JSON.parse(answer.body) as T, headers: answer.headers };
}
