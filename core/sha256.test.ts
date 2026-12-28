import { expect, test } from "vitest";

import { bytesToHex } from "./bytes.ts";
import { sha256Hex } from "./sha256.ts";

test("text is hashed as utf-8, not as code units", async () => {
	const text = 'příliš žluťoučký kůň ["text/plain","Paying charter@coinos.io"]';
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));

	expect(sha256Hex(text)).toBe(bytesToHex(new Uint8Array(digest)));
});
