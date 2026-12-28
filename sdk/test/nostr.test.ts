import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hexToBytes } from "../../core/bytes.js";
import { publicKeyFor, signEvent } from "../src/nostr";

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

describe("signing an event", () => {
  const key = "0000000000000000000000000000000000000000000000000000000000000001";

  it("hashes the event to the id nip-01 defines", () => {
    const draft = { kind: 23194, tags: [["p", "ab"]], content: "sealed", created_at: 1_700_000_000 };
    const event = signEvent(key, draft);
    const serialised = JSON.stringify([
      0,
      event.pubkey,
      draft.created_at,
      draft.kind,
      draft.tags,
      draft.content,
    ]);

    expect(event.id).toBe(sha256Hex(serialised));
    expect(event.pubkey).toBe(publicKeyFor(key));
    expect(event.sig).toHaveLength(128);
  });

  it("signs with a schnorr signature the curve verifies", async () => {
    const { schnorr } = await import("@noble/curves/secp256k1.js");
    const event = signEvent(key, { kind: 23194, tags: [], content: "x", created_at: 1 });

    expect(
      schnorr.verify(hexToBytes(event.sig), hexToBytes(event.id), hexToBytes(event.pubkey)),
    ).toBe(true);
  });
});
