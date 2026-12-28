export interface Door {
	specifier: string;
	entry: string;
}

export const DOORS: Door[] = [
	{ specifier: "thunder-bridge", entry: "sdk/src/index.ts" },
	{ specifier: "thunder-bridge/qr", entry: "sdk/src/entry/qr.ts" },
	{ specifier: "thunder-bridge/price", entry: "sdk/src/entry/price.ts" },
	{ specifier: "thunder-bridge/page", entry: "sdk/src/entry/page.ts" },
	{ specifier: "thunder-bridge/shop", entry: "sdk/src/entry/shop.ts" },
];
