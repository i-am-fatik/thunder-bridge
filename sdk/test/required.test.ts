import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "vitest";

const require = createRequire(import.meta.url);
const { exports } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("a program that still uses require loads every door", async () => {
  for (const door of Object.keys(exports)) {
    const specifier = door.replace(".", "thunder-bridge");

    expect(Object.keys(require(specifier)), specifier).toEqual(Object.keys(await import(specifier)));
  }
});
