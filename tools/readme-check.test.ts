import { expect, test } from "vitest";

import {
	driftIn,
	identifiersResolve,
	linksResolve,
	rendersOnNpm,
	walletsWereMeasured,
} from "./readme-check.ts";

const SURVEY = JSON.stringify({
	surveyedAt: "2026-08-12",
	domains: { "blink.sv": {}, "coinos.io": {} },
});

function walletSection(rows: string): string {
	return `## Which wallets work\n\n| Works | Address ends with |\n|---|---|\n${rows}\n\nlast surveyed 2026-08-12\n\n## Install\n`;
}

test("a backticked identifier the source never defines is drift", () => {
	const source = "export function invoiceFrom(): void {}";

	expect(identifiersResolve("call `invoiceFrom` and then `mintTheThing`", source)).toEqual([
		{
			check: "an identifier the docs backtick and the source does not define",
			detail: "mintTheThing",
		},
	]);
});

test("an identifier inside a fence is not held to that rule", () => {
	const readme = "```ts\nconst x = neverExported();\n```\n";

	expect(identifiersResolve(readme, "nothing")).toEqual([]);
});

test("a wallet the survey never measured is drift", () => {
	const readme = walletSection("| Blink | `@blink.sv` |\n| Wishful | `@wishful.example` |");

	expect(walletsWereMeasured(readme, SURVEY)).toEqual([
		{
			check: "a wallet the readme promises and the survey never measured",
			detail: "Wishful at wishful.example",
		},
	]);
});

test("a survey date the measurement does not carry is drift", () => {
	const readme = walletSection("| Blink | `@blink.sv` |").replace("2026-08-12", "2026-09-01");

	expect(walletsWereMeasured(readme, SURVEY)).toEqual([
		{
			check: "the readme states a survey date the measurement does not carry",
			detail: "readme says 2026-09-01, measured.json says 2026-08-12",
		},
	]);
});

test("an em dash and a github alert both fail, because npm renders neither the way github does", () => {
	expect(rendersOnNpm("a dash — here\n\n> [!WARNING]\n> careful\n")).toEqual([
		{ check: "an em or en dash, which the house style forbids", detail: "1 of them" },
		{ check: "a github alert, which npm renders as literal text", detail: "use bold instead" },
	]);
});

test("a link to a heading that moved is drift", () => {
	const drift = linksResolve("[gone](./README.md#no-such-heading)", "sdk/README.md");

	expect(drift).toEqual([
		{ check: "a link to a heading that is not there", detail: "./README.md#no-such-heading" },
	]);
});

test("the readme and the docs it hands off to have not drifted", () => {
	expect(driftIn(".")).toEqual([]);
});
