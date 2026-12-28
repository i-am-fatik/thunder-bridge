import { expect, test, vi } from "vitest";

import { addressesToReach, ask, type Verified, type WalletFetch } from "./outbound.ts";

const nameservers = vi.hoisted(() => ({ cancelled: 0 }));

vi.mock("node:dns/promises", async (importOriginal) => {
	const dns = await importOriginal<typeof import("node:dns/promises")>();
	const silent = () => new Promise<string[]>(() => {});
	const refused = () => Promise.reject(new Error("ENOTFOUND"));
	const scripted: Record<string, { four: () => Promise<string[]>; six: () => Promise<string[]> }> =
		{
			"nothing.example": { four: refused, six: refused },
			"silent.example": { four: silent, six: silent },
			"both.example": {
				four: async () => ["93.184.216.34"],
				six: async () => ["2606:2800:220:1:248:1893:25c8:1946"],
			},
			"four.example": { four: async () => ["93.184.216.34"], six: refused },
			"uncancellable.example": { four: async () => ["93.184.216.34"], six: refused },
		};

	return {
		...dns,
		lookup: () => Promise.reject(new Error("getaddrinfo holds a libuv thread and is never asked")),
		Resolver: function scriptedResolver() {
			const real = new dns.Resolver();
			let asked = "";
			return {
				resolve4: (host: string) => {
					asked = host;
					return scripted[host]?.four() ?? real.resolve4(host);
				},
				resolve6: (host: string) => scripted[host]?.six() ?? real.resolve6(host),
				cancel: () => {
					if (asked === "uncancellable.example") {
						throw new Error("Not implemented: cares.ChannelWrap.prototype.cancel");
					}
					nameservers.cancelled += 1;
					real.cancel();
				},
			};
		},
	};
});

const ENTRY = "https://93.184.216.34/pay";
const ELSEWHERE = "https://1.0.0.1/pay";
const READ_LIMIT = 262_144;

function answering(answer: (url: string) => Response): {
	walletFetch: WalletFetch;
	seen: string[];
} {
	const seen: string[] = [];
	const walletFetch: WalletFetch = async (url) => {
		seen.push(url);
		return answer(url);
	};

	return { walletFetch, seen };
}

function redirect(to: string, status = 302): Response {
	return new Response(null, { status, headers: { location: to } });
}

test("a redirect is refused and never followed when it leaves what we will reach", async () => {
	for (const somewhere of [
		"http://other.example/pay",
		"https://10.0.0.7/admin",
		"https://169.254.169.254/latest/meta-data/",
		"https://[fd00::1]/admin",
	]) {
		const { walletFetch, seen } = answering(() => redirect(somewhere));
		await expect(ask(walletFetch, ENTRY)).rejects.toThrow(/not a public https URL/);
		expect(seen).toEqual([ENTRY]);
	}
});

test("a redirect to another public server is followed and its answer comes back", async () => {
	const { walletFetch, seen } = answering((url) =>
		url === ENTRY ? redirect(ELSEWHERE) : Response.json({ pr: "lnbc1" }),
	);
	const answer = await ask(walletFetch, ENTRY);
	expect(JSON.parse(answer.body)).toEqual({ pr: "lnbc1" });
	expect(seen).toEqual([ENTRY, ELSEWHERE]);
});

test("a request told to stay on its origin follows a redirect on it and refuses one off it", async () => {
	const onIt = answering((url) =>
		url === ENTRY ? redirect("https://93.184.216.34/moved") : new Response("done"),
	);
	expect((await ask(onIt.walletFetch, ENTRY, { staysOnOrigin: true })).body).toBe("done");

	const offIt = answering(() => redirect(ELSEWHERE));
	await expect(ask(offIt.walletFetch, ENTRY, { staysOnOrigin: true })).rejects.toThrow(
		/redirected off its own origin/,
	);
	expect(offIt.seen).toEqual([ENTRY]);
});

test("a server that keeps redirecting is given up on", async () => {
	const { walletFetch, seen } = answering(() => redirect(ELSEWHERE));
	await expect(ask(walletFetch, ENTRY)).rejects.toThrow(/redirected more than 2 times/);
	expect(seen).toHaveLength(3);
});

test("a server that never stops talking is cut off, not read to the end", async () => {
	const chunk = 65_536;
	let pulled = 0;
	const forever = new ReadableStream({
		pull(stream) {
			pulled += 1;
			stream.enqueue(new Uint8Array(chunk).fill(97));
		},
	});
	const { walletFetch } = answering(() => new Response(forever));
	const answer = await ask(walletFetch, ENTRY);

	expect(answer.truncated).toBe(true);
	expect(pulled).toBeLessThanOrEqual(READ_LIMIT / chunk + 2);
	expect(answer.body.length).toBeLessThanOrEqual(READ_LIMIT + chunk);
});

test("an answer that fits is not marked truncated", async () => {
	const { walletFetch } = answering(() => new Response("a".repeat(READ_LIMIT)));
	const answer = await ask(walletFetch, ENTRY);
	expect(answer.truncated).toBe(false);
	expect(answer.body).toHaveLength(READ_LIMIT);
});

test("an empty answer is read without a body to read", async () => {
	const { walletFetch } = answering(() => new Response(null, { status: 204 }));
	const answer = await ask(walletFetch, ENTRY);
	expect(answer).toMatchObject({ status: 204, ok: true, body: "", truncated: false });
});

test("a redirect that does not say where to is refused rather than retried", async () => {
	const { walletFetch, seen } = answering(() => new Response(null, { status: 302 }));
	await expect(ask(walletFetch, ENTRY)).rejects.toThrow(/without saying where to/);
	expect(seen).toEqual([ENTRY]);
});

test("the transport is handed the addresses that were verified, so it never resolves the name itself", async () => {
	const handed: Verified[][] = [];
	const walletFetch: WalletFetch = async (_url, _sent, _signal, at) => {
		handed.push([...at]);
		return new Response("done");
	};

	await ask(walletFetch, ENTRY);

	expect(handed).toEqual([[{ address: "93.184.216.34", family: 4 }]]);
});

test("a name nothing answers for is refused here, not left to the connection", async () => {
	await expect(addressesToReach("https://nothing.example/")).rejects.toThrow(
		"resolves to an address we do not reach",
	);
});

test("a name whose nameserver never answers is given up on and its query cancelled", async () => {
	const cancelledBefore = nameservers.cancelled;
	const asked = Date.now();

	await expect(addressesToReach("https://silent.example/")).rejects.toThrow(
		"resolves to an address we do not reach",
	);

	expect(Date.now() - asked).toBeGreaterThanOrEqual(4_900);
	expect(nameservers.cancelled).toBe(cancelledBefore + 1);
}, 10_000);

test("a name is asked for both address families, and one that has only IPv4 still resolves", async () => {
	expect(await addressesToReach("https://both.example/")).toEqual([
		{ address: "93.184.216.34", family: 4 },
		{ address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
	]);
	expect(await addressesToReach("https://four.example/")).toEqual([
		{ address: "93.184.216.34", family: 4 },
	]);
});

test("a runtime that cannot cancel a query still gets the addresses it resolved", async () => {
	expect(await addressesToReach("https://uncancellable.example/")).toEqual([
		{ address: "93.184.216.34", family: 4 },
	]);
});

test("an address written into the url is judged as it is, without asking anyone", async () => {
	expect(await addressesToReach("https://[2606:4700:4700::1111]/")).toEqual([
		{ address: "2606:4700:4700::1111", family: 6 },
	]);
	await expect(addressesToReach("https://[::ffff:127.0.0.1]/")).rejects.toThrow();
});

test("what is verified is handed on, so nothing resolves the name a second time", async () => {
	const at = await addressesToReach("https://example.com/");

	expect(at.length).toBeGreaterThan(0);
	expect(at.every((one) => typeof one.address === "string" && one.family > 0)).toBe(true);
});
