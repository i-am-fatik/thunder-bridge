import { plainFetch, Shop, type ShopStore, type StoredInvoice } from "thunder-bridge/shop";

type Bindings = { SHOP_ID: string; RELAYS: string };

export default {
	async fetch(_request: Request, { SHOP_ID, RELAYS }: Bindings): Promise<Response> {
		const sales: StoredInvoice[] = [];
		const read: string[] = [];
		const store = {
			ordersToDeliver: async () => [],
			invoicesToCheck: async () => [],
			invoice: async () => null,
			invoicesAmong: async () => [],
			addInvoice: async (invoice: StoredInvoice) => sales.push(invoice) > 0,
			closeInvoice: async () => {},
			relayCursor: async () => null,
			recordRelayCursor: async (relay: string) => {
				read.push(relay);
			},
		} as unknown as ShopStore;
		const shop = new Shop({
			lightningAddress: "shop@wallet.example.com",
			store,
			nostrReceipts: { shopId: SHOP_ID, relays: RELAYS.split(" ") },
			rangeForPrintedCode: () => ({ least: 21_000 as never, most: 21_000 as never }),
			deliver: async () => {},
			reportProblem: async () => {},
			walletFetch: plainFetch,
		});
		await shop.reconcile();

		return Response.json({ sales: sales.map(({ printedCodeId }) => printedCodeId), read });
	},
};
