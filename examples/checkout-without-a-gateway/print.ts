import { writeFileSync } from "node:fs";
import { invoiceFrom, sats } from "thunder-bridge";
import { printedLink } from "thunder-bridge/page";
import { qrToSvg } from "thunder-bridge/qr";
import { randomId } from "thunder-bridge/shop";

const [page, label, least, most = least] = process.argv.slice(2);
const { LIGHTNING_ADDRESS, NOSTR_SHOP_ID = "", NOSTR_RELAYS = "" } = process.env;
if (!page || !label || !least || !LIGHTNING_ADDRESS) {
  throw new Error(
    "LIGHTNING_ADDRESS=you@wallet.example bun print.ts https://your.shop table-4 5000 [most], in sats",
  );
}

const id = randomId();
const range = [sats(Number(least)), sats(Number(most))] as const;
const link = printedLink(page, {
  lightningAddress: LIGHTNING_ADDRESS,
  leastMsat: range[0],
  mostMsat: range[1],
  id,
  nostrReceipts:
    NOSTR_SHOP_ID === "" ? null : { shopId: NOSTR_SHOP_ID, relays: NOSTR_RELAYS.split(" ") },
});
for (const amount of new Set(range)) {
  await invoiceFrom(LIGHTNING_ADDRESS, amount);
}
writeFileSync(`${label}.svg`, qrToSvg(link));

console.log(`${label}.svg opens ${link}`);
console.log(`add this to PRINTED_CODES, and keep for yourself that it is ${label}:`);
console.log(JSON.stringify({ [id]: { leastSats: Number(least), mostSats: Number(most) } }));
