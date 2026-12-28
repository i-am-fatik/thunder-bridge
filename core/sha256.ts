import { sha256 } from "@noble/hashes/sha2.js";

import { bytesToHex } from "./bytes.ts";

export function sha256Hex(text: string): string {
	return bytesToHex(sha256(new TextEncoder().encode(text)));
}
