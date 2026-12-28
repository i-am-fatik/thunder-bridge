/** Why one wallet in the list could not be used */
export type WalletReason =
	| "address-unusable"
	| "unreachable"
	| "amount-not-accepted"
	| "cannot-prove-delivery"
	| "invoice-refused";

/** One wallet on the list that could not be used, and the reason it could not */
export type WalletFailure = { address: string; reason: WalletReason };

/** Thrown when a wallet did not give an invoice that can be proved, `reason` says why */
export class SellerWalletError extends Error {
	readonly reason: WalletReason;

	constructor(reason: WalletReason, message: string) {
		super(message);
		this.name = "SellerWalletError";
		this.reason = reason;
	}
}

/** Thrown where a runtime has no way to pin a connection and nobody chose `plainFetch` */
export class PlainFetchNeededError extends Error {
	constructor(cause: unknown) {
		super(
			"this runtime cannot pin a connection to an address already checked, pass plainFetch as walletFetch to go without the pin",
			{ cause },
		);
		this.name = "PlainFetchNeededError";
	}
}

/** Thrown when no wallet on your list could issue a provable invoice, `wallets` says why each refused */
export class NoWalletAvailableError extends Error {
	readonly wallets: WalletFailure[];

	constructor(wallets: WalletFailure[]) {
		super(wallets.map((wallet) => `${wallet.address} ${wallet.reason}`).join(", "));
		this.name = "NoWalletAvailableError";
		this.wallets = wallets;
	}
}
