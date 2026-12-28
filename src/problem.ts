import type { WalletFailure, WalletReason } from "../core/refusal.ts";

export {
	NoWalletAvailable,
	SellerWalletError,
	type WalletFailure,
	type WalletReason,
} from "../core/refusal.ts";

export const INVALID_REQUEST = "urn:problem-type:thunder-bridge:invalid-request";
export const NO_WALLET_AVAILABLE = "urn:problem-type:thunder-bridge:no-wallet-available";
export const REQUEST_IN_FLIGHT = "urn:problem-type:thunder-bridge:request-in-flight";
export const KEY_REUSED = "urn:problem-type:thunder-bridge:idempotency-key-reused";
export const ALREADY_WATCHED = "urn:problem-type:thunder-bridge:payment-already-watched";
export const WEBHOOK_UNCONFIRMED = "urn:problem-type:thunder-bridge:webhook-unconfirmed";
export const VERIFY_UNCONFIRMED = "urn:problem-type:thunder-bridge:verify-unconfirmed";
export const VERIFY_HOST_REFUSED = "urn:problem-type:thunder-bridge:verify-host-refused";
export const VERIFY_UNCONSENTED = "urn:problem-type:thunder-bridge:verify-unconsented";
export const TOO_MANY_PENDING = "urn:problem-type:thunder-bridge:too-many-pending";
export const CALLER_UNKNOWN = "urn:problem-type:thunder-bridge:caller-unknown";

const STATUS: Record<WalletReason, number> = {
	"address-unusable": 400,
	"amount-not-accepted": 400,
	"cannot-prove-delivery": 422,
	"invoice-refused": 422,
	unreachable: 502,
};

export class MalformedRequest extends Error {}

export class BodyTooLarge extends Error {}

export function statusForWallets(wallets: WalletFailure[]): number {
	const codes = wallets.map((wallet) => STATUS[wallet.reason]);
	if (codes.includes(502)) {
		return 502;
	}
	if (codes.includes(422)) {
		return 422;
	}
	return 400;
}
