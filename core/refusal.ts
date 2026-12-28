export type WalletReason =
	| "address-unusable"
	| "unreachable"
	| "amount-not-accepted"
	| "cannot-prove-delivery"
	| "invoice-refused";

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
			"this runtime cannot pin a connection to an address already checked, pass plainFetch as send to go without the pin",
			{ cause },
		);
		this.name = "PlainFetchNeededError";
	}
}

export class NoWalletAvailable extends Error {
	readonly wallets: WalletFailure[];

	constructor(wallets: WalletFailure[]) {
		super(wallets.map((wallet) => `${wallet.address} ${wallet.reason}`).join(", "));
		this.wallets = wallets;
	}
}
