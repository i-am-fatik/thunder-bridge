/** Why a wallet gave no invoice that can be used */
export type WalletReason =
	/** Not a Lightning address on a public host */
	| "address-unusable"
	/**
	 * No answer, an error, an answer of another shape than LUD-06 asks for, or a host that
	 * resolves to a private address
	 */
	| "unreachable"
	/** The wallet, or the printed code, does not take this amount */
	| "amount-not-accepted"
	/**
	 * Nobody could prove a payment there. The metadata does not name the address, the wallet is
	 * known to keep the preimage, or its LUD-21 `verify` address is missing, on another origin or
	 * about another invoice
	 */
	| "cannot-prove-delivery"
	/** The invoice cannot be decoded, is for another amount, does not commit to what was asked, or is not unpaid */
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
