import { BECH32_CHARSET, bech32Polymod, decodeInvoice, expandedHrp } from "./bolt11.ts";
import { ask, BODY_LIMIT_BYTES, type Sent, type WalletFetch } from "./outbound.ts";
import {
	NoWalletAvailableError,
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

const RESOLVE_TIMEOUT_MS = 30_000;

/** An invoice a lightning address issued, with everything needed to watch and to prove it */
export type Resolved = {
	address: string;
	bolt11: string;
	verifyUrl: string;
	paymentHash: string;
	expiresAtSecs: number;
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
	expiresAtSecs: number;
};

export type PayRequest = {
	tag: string;
	callback: string;
	metadata: string;
	minSendable: number;
	maxSendable: number;
	allowsNostr?: boolean;
	nostrPubkey?: string;
};

const NAMES_ONE_ACCOUNT = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const NOSTR_KEY = /^[0-9a-f]{64}$/;

export async function resolve(
	walletFetch: WalletFetch,
	addresses: string[],
	amountMsat: number,
): Promise<Resolved> {
	const deadline = AbortSignal.timeout(RESOLVE_TIMEOUT_MS);
	const refusals: WalletFailure[] = [];

	for (const address of addresses) {
		if (deadline.aborted) {
			break;
		}
		try {
			return await resolveAddress(walletFetch, address, amountMsat, deadline);
		} catch (refusal: unknown) {
			if (!(refusal instanceof SellerWalletError)) {
				throw refusal;
			}
			console.warn(`wallet ${address} refused, ${refusal.reason}: ${refusal.message}`);
			refusals.push({ address, reason: refusal.reason });
		}
	}
	throw new NoWalletAvailableError(refusals);
}

export async function payRequestOf(
	walletFetch: WalletFetch,
	address: string,
	deadline: AbortSignal,
): Promise<PayRequest> {
	return readPayRequest(address, await answered(walletFetch, payRequestUrl(address), deadline));
}

export function readPayRequest(address: string, said: unknown): PayRequest {
	const pay = Object(said) as PayRequest;
	if (pay.tag !== "payRequest" || typeof pay.callback !== "string" || pay.callback === "") {
		throw new SellerWalletError("unreachable", `${address} answered with no payRequest`);
	}

	return pay;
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
	walletFetch: WalletFetch,
	address: string,
	amountMsat: number,
	deadline: AbortSignal,
): Promise<Resolved> {
	const {
		address: from,
		bolt11,
		verifyUrl,
		paymentHash,
		expiresAtSecs,
	} = await mintBound(walletFetch, address, amountMsat, null, deadline);

	return { address: from, bolt11, verifyUrl, paymentHash, expiresAtSecs };
}

async function mintBound(
	walletFetch: WalletFetch,
	address: string,
	amountMsat: number,
	nostrReceiptRequest: string | null,
	deadline: AbortSignal,
): Promise<Bound> {
	const pay = await payRequestOf(walletFetch, address, deadline);
	refuseUnlessItTakes(address, pay, amountMsat);
	const asked = walletKeyOf(pay) === null ? null : nostrReceiptRequest;
	const said = await answered(walletFetch, callbackFor(pay, amountMsat, asked), deadline);

	return bindInvoice(address, pay, said, amountMsat, asked);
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
	said: unknown,
	amountMsat: number,
	nostrReceiptRequest: string | null,
): Bound {
	const { pr, verify } = Object(said) as Record<string, unknown>;
	if (typeof pr !== "string" || pr === "") {
		throw new SellerWalletError("unreachable", `${address} returned no invoice`);
	}
	if (typeof verify !== "string" || !publicHttps(verify)) {
		throw new SellerWalletError(
			"cannot-prove-delivery",
			`${address} publishes no usable LUD-21 verify URL`,
		);
	}

	const issued = decodeIssued(address, pr);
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
		bolt11: pr,
		verifyUrl: verify,
		paymentHash: issued.paymentHash,
		expiresAtSecs: issued.expiresAtSecs,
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
	walletFetch: WalletFetch,
	address: string,
	amountMsat: number,
	nostrReceiptRequest: string | null,
	deadline: AbortSignal,
): Promise<Bound> {
	const bound = await mintBound(walletFetch, address, amountMsat, nostrReceiptRequest, deadline);
	refuseForeignVerify(bound);
	refuseUnlessOpen(
		bound,
		await askVerify(walletFetch, bound.verifyUrl, deadline).catch((cause: unknown) => {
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

async function answered(
	walletFetch: WalletFetch,
	url: string,
	deadline: AbortSignal,
): Promise<unknown> {
	try {
		return await answeredJson(walletFetch, url, { deadline });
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
	const { paymentHash, descriptionHash, amountMsat, expiresAtSecs } = decodeInvoice(bolt11);
	if (paymentHash === null || expiresAtSecs === null) {
		throw new SellerWalletError("invoice-refused", `${address} issued an invoice we cannot decode`);
	}

	return { paymentHash, descriptionHash, amountMsat, expiresAtSecs };
}

/** Ask a verify address and keep what it said apart from what it left unsaid */
export async function askVerify(
	walletFetch: WalletFetch,
	verifyUrl: string,
	deadline?: AbortSignal,
): Promise<VerifyAnswer> {
	return readVerify(await answeredJson(walletFetch, verifyUrl, { staysOnOrigin: true, deadline }));
}

export function readVerify(said: unknown): VerifyAnswer {
	const { settled, preimage, pr } = Object(said) as Record<string, unknown>;

	return {
		settled: typeof settled === "boolean" ? settled : null,
		preimage: typeof preimage === "string" ? preimage : null,
		invoice: typeof pr === "string" ? pr : null,
	};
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

async function answeredJson(
	walletFetch: WalletFetch,
	url: string,
	sent: Pick<Sent, "deadline" | "staysOnOrigin">,
): Promise<unknown> {
	const answer = await ask(walletFetch, url, { headers: { accept: "application/json" }, ...sent });
	if (!answer.ok) {
		throw new Error(`${url} answered ${answer.status}`);
	}
	if (answer.truncated) {
		throw new Error(`${url} answered with more than the ${BODY_LIMIT_BYTES} bytes we read`);
	}

	return JSON.parse(answer.body);
}
