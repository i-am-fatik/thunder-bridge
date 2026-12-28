import { type Resolved, resolve } from "../../core/lnurl.js";
import type { WalletFetch } from "../../core/outbound.js";
import { pinnedToTheAddressWeVerified } from "../../core/pinned.js";
import { type Amount, amountNow } from "./amount.js";

/**
 * An invoice from the first address on the list that will issue one, with the URL its wallet
 * answers "was it paid" at. It is checked to be for this amount and to commit to the metadata
 * of its address. `Shop` also asks that URL before it shows an invoice, this does not.
 *
 * Server side: it resolves hostnames and refuses a private one, which no browser can
 * do. Throws `NoWalletAvailableError` when no address on the list would serve. The whole list
 * gets 30 seconds, and an address it did not get to is missing from `wallets`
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
