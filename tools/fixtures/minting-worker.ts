import { invoiceFrom, msat, plainFetch } from "thunder-bridge";

import { askVerify } from "../../core/lnurl.ts";

export default {
	async fetch(request: Request): Promise<Response> {
		const asked = new URL(request.url);
		try {
			if (asked.pathname === "/ask") {
				return Response.json(await askVerify(plainFetch, asked.searchParams.get("at") as string));
			}
			const walletFetch = asked.pathname === "/plain" ? plainFetch : undefined;

			return Response.json(await invoiceFrom("shop@wallet.example.com", msat(21_000), walletFetch));
		} catch (refused: unknown) {
			return Response.json({ refused: String(refused) }, { status: 502 });
		}
	},
};
