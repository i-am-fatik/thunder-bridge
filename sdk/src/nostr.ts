import { schnorr } from "@noble/curves/secp256k1.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes } from "../../core/bytes.js";

/** A nostr event as NIP-01 puts it on the wire, snake_case and all */
export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

/** Everything about an event except what signing derives from it */
export interface EventDraft {
  kind: number;
  tags: string[][];
  content: string;
  created_at: number;
}

export function publicKeyFor(privateKeyHex: string): string {
  return bytesToHex(schnorr.getPublicKey(hexToBytes(privateKeyHex)));
}

/** Sign a draft into a full event, hashing it to its id the way NIP-01 spells out */
export function signEvent(privateKeyHex: string, draft: EventDraft): NostrEvent {
  const pubkey = publicKeyFor(privateKeyHex);
  const id = idOf(pubkey, draft);

  return {
    id,
    pubkey,
    created_at: draft.created_at,
    kind: draft.kind,
    tags: draft.tags,
    content: draft.content,
    sig: bytesToHex(schnorr.sign(hexToBytes(id), hexToBytes(privateKeyHex))),
  };
}

/**
 * Whether an event hashes to the id it claims and carries the signature of the
 * key it claims, which is all a relay handing it to us has earned
 */
export function verifyEvent(event: NostrEvent): boolean {
  try {
    return (
      idOf(event.pubkey, event) === event.id &&
      schnorr.verify(hexToBytes(event.sig), hexToBytes(event.id), hexToBytes(event.pubkey))
    );
  } catch {
    return false;
  }
}

function idOf(pubkey: string, draft: EventDraft): string {
  return bytesToHex(
    sha256(
      new TextEncoder().encode(
        JSON.stringify([0, pubkey, draft.created_at, draft.kind, draft.tags, draft.content]),
      ),
    ),
  );
}
