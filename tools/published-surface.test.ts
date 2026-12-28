import { readdirSync, readFileSync } from "node:fs";
import { builtinModules, createRequire } from "node:module";
import { expect, test } from "vitest";

import { surfaceOf } from "./api-reference.ts";
import { DOORS } from "./doors.ts";

const require = createRequire(import.meta.url);

const BACKTICKED = /`([A-Za-z_$][\w$]*)`/g;
const PROSE = ["sdk/README.md", "docs/api.md", "docs/proving-a-payment.md"];
const CARED_ABOUT =
	/Error$|Fault$|Code$|^Msat$|^Amount$|^sats$|^msat$|^fiat$|Payment$|Printed$|Id$|^watch/;

const doors = surfaceOf(".");
const exported = new Set<string>();
const members = new Set<string>();
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;
for (const items of doors.values()) {
	for (const item of items) {
		exported.add(item.name);
		for (const member of item.members) {
			members.add(member.name);
		}
		for (const found of item.signature.matchAll(IDENTIFIER)) {
			members.add(found[0]);
		}
	}
}

async function importableFrom(specifier: string): Promise<string[]> {
	const built = specifier === "thunder-bridge" ? "index" : specifier.replace("thunder-bridge/", "");
	const module = (await import(`../sdk/dist/${built}.js`)) as Record<string, unknown>;

	return Object.keys(module).filter((name) => name !== "default");
}

test("every door the reference lists is importable from the built package", async () => {
	for (const door of DOORS) {
		expect(await importableFrom(door.specifier)).not.toHaveLength(0);
	}
});

test("a name the documentation backticks is exported by a door or is a member of one", () => {
	const promised = new Set<string>();
	for (const path of PROSE) {
		const prose = readFileSync(path, "utf8").replace(/```[a-z]*\n[\s\S]*?```/g, "");
		for (const found of prose.matchAll(BACKTICKED)) {
			promised.add(found[1] as string);
		}
	}

	const owed = [...promised].filter(
		(name) => CARED_ABOUT.test(name) && !exported.has(name) && !members.has(name),
	);

	expect(owed).toEqual([]);
});

test("the error classes a caller catches are exported, and so is every fault union", () => {
	for (const name of [
		"AmountError",
		"AmountFault",
		"PlainFetchNeededError",
		"NoWalletAvailableError",
		"SellerWalletError",
	]) {
		expect(exported, `${name} is part of the failure contract`).toContain(name);
	}
});

test("a type an exported function returns can be named by a consumer", () => {
	for (const name of ["Msat", "Amount", "Resolved", "InvoiceAnswer", "Watched", "ShopAnswer"]) {
		expect(exported, `${name} appears in a published signature`).toContain(name);
	}
});

test("an error class is importable at runtime, not merely declared", async () => {
	const main = await importableFrom("thunder-bridge");
	for (const name of ["AmountError", "PlainFetchNeededError", "NoWalletAvailableError"]) {
		expect(main).toContain(name);
	}
});

test("AmountError is recognisable across entry points, where instanceof is not", async () => {
	const { AmountError, sats } = (await import("../sdk/dist/index.js")) as {
		AmountError: { is: (failure: unknown) => boolean };
		sats: (whole: number) => number;
	};
	const { decimalsOf } = (await import("../sdk/dist/price.js")) as {
		decimalsOf: (currency: string) => number;
	};

	const near = (() => {
		try {
			sats(0);
		} catch (refused: unknown) {
			return refused;
		}
	})();
	const far = (() => {
		try {
			decimalsOf("XYZ");
		} catch (refused: unknown) {
			return refused;
		}
	})();

	expect(near).toBeInstanceOf(Error);
	expect(far).toBeInstanceOf(Error);
	expect(AmountError.is(near)).toBe(true);
	expect(AmountError.is(far)).toBe(true);
	expect((near as { code: string }).code).toBe("not-whole-satoshi");
	expect((far as { code: string }).code).toBe("unknown-currency");
});

test("every type in a public member's signature can be named by a consumer", () => {
	const shop = [...doors.values()].flat().find((item) => item.name === "Shop");
	expect(shop).toBeDefined();

	const BUILT_IN = new Set([
		"Promise",
		"Request",
		"Response",
		"AbortSignal",
		"Record",
		"Array",
		"string",
		"number",
		"boolean",
		"void",
		"null",
		"undefined",
		"unknown",
		"never",
		"Partial",
		"Omit",
		"Pick",
		"HTMLElement",
		"Uint8Array",
		"Error",
		"Date",
		"Map",
		"Set",
	]);

	const owed = new Set<string>();
	for (const member of shop?.members ?? []) {
		for (const found of member.signature.matchAll(/\b([A-Z][A-Za-z0-9]*)\b/g)) {
			const name = found[1] as string;
			if (BUILT_IN.has(name) || exported.has(name)) {
				continue;
			}
			owed.add(`${member.name}: ${name}`);
		}
	}

	expect([...owed]).toEqual([]);
});

test("every node built-in the built package reaches for keeps its node: prefix and tells a bundler to leave it", () => {
	const DYNAMIC_IMPORT = /import\(\s*((?:\/\*[^*]*\*\/\s*)*)"([^"]+)"\s*\)/g;
	const builtins = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]));
	const reached: string[] = [];

	for (const file of readdirSync("sdk/dist").filter((name) => name.endsWith(".js"))) {
		for (const [, hints, specifier] of readFileSync(`sdk/dist/${file}`, "utf8").matchAll(
			DYNAMIC_IMPORT,
		)) {
			if (!builtins.has(specifier as string)) {
				continue;
			}
			reached.push(specifier as string);
			expect(specifier, `${file} strips the prefix Deno needs`).toMatch(/^node:/);
			expect(hints, `${file} lets a browser bundler try to resolve ${specifier}`).toContain(
				"webpackIgnore: true",
			);
		}
	}

	expect(reached).toContain("node:net");
});

const ONLY_A_GATEWAY_HAS = [
	/[\w.-]*thunder-bridge\.agora\.gripe/,
	/\/(?:incoming-payments|watched-payments|quotes|ws-tickets|webhook-key)\b/,
	/\/ws\/(?:incoming-payments|triggers|tickets)\b/,
	/\b(?:CLUSTER_KEY|GATEWAY_TOKEN|MINTING|CLIENT_KEYS|VERIFY_CHALLENGE)\b/,
	/urn:problem-type/,
];

test("nothing that ships names a gateway's address, route or variable", () => {
	const shipped = ["sdk/package.json", "sdk/README.md"].concat(
		readdirSync("sdk/dist").map((name) => `sdk/dist/${name}`),
	);
	const named = shipped.flatMap((file) =>
		ONLY_A_GATEWAY_HAS.flatMap((mark) => readFileSync(file, "utf8").match(mark)?.[0] ?? []).map(
			(found) => `${file}: ${found}`,
		),
	);

	expect(named).toEqual([]);
});

test("a door that is gone cannot be imported", () => {
	const { exports } = JSON.parse(readFileSync("sdk/package.json", "utf8"));

	expect(Object.keys(exports).map((at) => at.replace(".", "thunder-bridge"))).toEqual(
		DOORS.map((door) => door.specifier),
	);
	for (const gone of ["thunder-bridge/bank", "thunder-bridge/nwc"]) {
		expect(() => require.resolve(gone)).toThrow(/not defined by "exports"/);
	}
});
