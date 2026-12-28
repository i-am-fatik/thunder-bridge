import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { expect, test } from "vitest";

import { DOORS } from "./doors.ts";

const RELATIVE_IMPORT = /(?:from|import)\s*\(?\s*"(\.[^"]+)"/g;

function reachedFrom(files: string[]): Set<string> {
	const reached = new Set<string>();
	const waiting = [...files];
	for (let file = waiting.pop(); file !== undefined; file = waiting.pop()) {
		if (reached.has(file)) {
			continue;
		}
		reached.add(file);
		for (const [, target] of readFileSync(file, "utf8").matchAll(RELATIVE_IMPORT)) {
			waiting.push(normalize(join(dirname(file), target as string)).replace(/\.js$/, ".ts"));
		}
	}
	return reached;
}

test("every source file is reached from a door of the package", () => {
	const sources = ["core", "sdk/src"].flatMap((root) =>
		readdirSync(root, { recursive: true, encoding: "utf8" })
			.filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
			.map((name) => join(root, name)),
	);
	const reached = reachedFrom(DOORS.map((door) => door.entry));

	expect(sources.filter((file) => !reached.has(file))).toEqual([]);
});
