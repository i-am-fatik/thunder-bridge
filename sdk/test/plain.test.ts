import { afterEach, expect, it, vi } from "vitest";

import { sha256Hex } from "../../core/sha256.js";
import { msat } from "../src/amount";
import { plainFetch } from "../src/plain";
import { invoiceFrom } from "../src/rail";
import { bolt11 } from "./encode";
import { jsonResponse, stubFetch } from "./harness";

vi.mock("node:dns/promises", () => ({
  Resolver: function everyHostResolvesPublic() {
    return { resolve4: async () => ["93.184.216.34"], resolve6: async () => [], cancel: () => {} };
  },
}));

const ADDRESS = "shop@wallet.example.com";
const PAY_REQUEST = "https://wallet.example.com/.well-known/lnurlp/shop";
const METADATA = JSON.stringify([["text/identifier", ADDRESS]]);

afterEach(() => {
  vi.unstubAllGlobals();
});

it("refuses an invoice for another amount under plain fetching as it does under the pin", async () => {
  stubFetch({
    [PAY_REQUEST]: () =>
      jsonResponse({
        tag: "payRequest",
        callback: "https://wallet.example.com/pay",
        metadata: METADATA,
        minSendable: 1000,
        maxSendable: 1_000_000,
      }),
    "https://wallet.example.com/pay?amount=21000": () =>
      jsonResponse({
        pr: bolt11({
          paymentHash: "ab".repeat(32),
          amountMsat: 42_000,
          descriptionHash: sha256Hex(METADATA),
        }),
        verify: "https://wallet.example.com/verify/1",
      }),
  });

  await expect(invoiceFrom(ADDRESS, msat(21_000), plainFetch)).rejects.toMatchObject({
    wallets: [{ address: ADDRESS, reason: "invoice-refused" }],
  });
});

it("never contacts a private address a wallet redirects to under plain fetching", async () => {
  const calls = stubFetch({
    [PAY_REQUEST]: () =>
      new Response(null, { status: 302, headers: { location: "https://127.0.0.1/" } }),
  });

  await expect(invoiceFrom(ADDRESS, msat(21_000), plainFetch)).rejects.toThrow();
  expect(calls.map((call) => [call.url, call.init?.redirect])).toEqual([[PAY_REQUEST, "manual"]]);
});

it("refuses an invoice whose proof would come from a private address", async () => {
  const calls = stubFetch({
    [PAY_REQUEST]: () =>
      jsonResponse({
        tag: "payRequest",
        callback: "https://wallet.example.com/pay",
        metadata: METADATA,
        minSendable: 1000,
        maxSendable: 1_000_000,
      }),
    "https://wallet.example.com/pay?amount=21000": () =>
      jsonResponse({
        pr: bolt11({
          paymentHash: "ab".repeat(32),
          amountMsat: 21_000,
          descriptionHash: sha256Hex(METADATA),
        }),
        verify: "https://127.0.0.1/verify/1",
      }),
  });

  await expect(invoiceFrom(ADDRESS, msat(21_000), plainFetch)).rejects.toMatchObject({
    wallets: [{ address: ADDRESS, reason: "cannot-prove-delivery" }],
  });
  expect(calls).toHaveLength(2);
});
