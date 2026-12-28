import type { WalletFetch } from "../../core/outbound.js";

/**
 * Plain fetching, for a runtime that cannot pin a connection to the address the
 * guard checked, such as Cloudflare Workers. Pass it as `walletFetch`. Every hop is still
 * checked before it is followed. What you give up is the pin, so a name that starts
 * resolving to a private address between the check and the connection is not caught
 */
export const plainFetch: WalletFetch = (url, sent, signal) =>
  fetch(url, {
    headers: sent.headers ?? {},
    redirect: "manual",
    signal,
  });
