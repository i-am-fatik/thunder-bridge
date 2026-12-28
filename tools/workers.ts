import { build } from "esbuild";
import {
	convertV4MiniflareOptions,
	Miniflare,
	WebSocketPair,
	Response as WorkerResponse,
} from "miniflare";

import { DOORS } from "./doors.ts";

export type Internet = (request: Request) => Promise<Response> | Response;

/** What a relay sends back for one frame it was sent */
export type Relays = (relay: string, frame: string) => string[];

const COMPATIBILITY_DATE = "2026-12-01";
const PUBLIC_ADDRESS = "93.184.216.34";

export async function bundled(entry: string): Promise<string> {
	const { outputFiles } = await build({
		entryPoints: [entry],
		bundle: true,
		format: "esm",
		write: false,
		alias: Object.fromEntries(DOORS.map((door) => [door.specifier, `./${door.entry}`]).reverse()),
		external: ["node:*"],
		loader: { ".html": "text", ".sql": "text" },
		logLevel: "silent",
	});

	return outputFiles[0]?.text as string;
}

export async function inWorkers(
	entry: string,
	internet: Internet,
	{
		relays,
		...options
	}: { relays?: Relays; bindings?: Record<string, string>; d1Databases?: string[] } = {},
): Promise<Miniflare> {
	const running = new Miniflare(
		convertV4MiniflareOptions({
			modules: true,
			script: await bundled(entry),
			compatibilityDate: COMPATIBILITY_DATE,
			compatibilityFlags: ["nodejs_compat"],
			outboundService: async (asked) => {
				const { pathname, searchParams } = new URL(asked.url);
				if (pathname === "/dns-query") {
					return WorkerResponse.json(
						resolvingPublic(searchParams.get("name") as string, searchParams.get("type") as string),
					);
				}
				if (relays !== undefined && asked.headers.get("upgrade") === "websocket") {
					return connected((frame) => relays(asked.url, frame));
				}
				const answer = await internet(asked as unknown as Request);

				return new WorkerResponse(await answer.text(), {
					status: answer.status,
					headers: Object.fromEntries(answer.headers),
				});
			},
			...options,
		}),
	);
	const at = await running.ready;
	running.dispatchFetch = ((url: string, init?: RequestInit) => {
		const { pathname, search } = new URL(url);

		return fetch(new URL(pathname + search, at), init);
	}) as never;

	return running;
}

function connected(answers: (frame: string) => string[]): WorkerResponse {
	const { 0: client, 1: server } = new WebSocketPair();
	server.accept();
	server.addEventListener("message", ({ data }) => {
		for (const frame of answers(String(data))) {
			server.send(frame);
		}
	});

	return new WorkerResponse(null, { status: 101, webSocket: client });
}

function resolvingPublic(name: string, type: string) {
	const flags = { Status: 0, TC: false, RD: true, RA: true, AD: false, CD: false };
	const Question = [{ name, type: type === "A" ? 1 : 28 }];
	const Answer = type === "A" ? [{ name, type: 1, TTL: 60, data: PUBLIC_ADDRESS }] : [];

	return { ...flags, Question, Answer };
}
