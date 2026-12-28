import { type Resolved, resolve } from "../../core/lnurl.js";
import type { WalletFetch } from "../../core/outbound.js";
import { pinnedToTheAddressWeVerified } from "../../core/pinned.js";
import { type Amount, amountNow } from "./amount.js";

/**
 * A provable invoice from the first address on the list that will issue one. It comes
 * back with everything you need to prove it came from the address you asked for, and
 * with the URL its wallet answers "was it paid" at.
 *
 * Server side: it resolves hostnames and refuses a private one, which no browser can
 * do. Throws `NoWalletAvailableError` when no address on the list would serve
 */
export async function invoiceFrom(
  lightningAddresses: string | string[],
  amount: Amount,
  walletFetch: WalletFetch = pinnedToTheAddressWeVerified,
): Promise<Resolved> {
  const addresses =
    typeof lightningAddresses === "string" ? [lightningAddresses] : lightningAddresses;

  return resolve(walletFetch, addresses, await amountNow(amount));
}
