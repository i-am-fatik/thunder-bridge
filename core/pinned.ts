import type { ClientRequest, IncomingHttpHeaders, IncomingMessage } from "node:http";
import type { RequestOptions } from "node:https";

import type { Send, Verified } from "./outbound.ts";
import { PlainFetchNeededError } from "./refusal.ts";

const HTTPS_PORT = 443;
const CARRIES_NO_BODY = [204, 205, 304];
const CANNOT_PIN = "ERR_OPTION_NOT_IMPLEMENTED";

export const pinnedToTheAddressWeVerified: Send = async (url, sent, signal, at) => {
	const asked = new URL(url);
	const first = at[0];
	if (first === undefined) {
		throw new Error(`${url} resolved to nothing worth connecting to`);
	}
	const { request } = await import(/* webpackIgnore: true */ "node:https");
	const { Readable } = await import(/* webpackIgnore: true */ "node:stream");

	return new Promise<Response>((settle, fail) => {
		if (signal.aborted) {
			fail(signal.reason);
			return;
		}

		const call = pinning(request, reaching(asked, sent, at, first), (answer) => {
			const status = answer.statusCode ?? 502;
			try {
				settle(
					new Response(
						CARRIES_NO_BODY.includes(status) ? null : (Readable.toWeb(answer) as ReadableStream),
						{ status, headers: headersOf(answer.headers) },
					),
				);
			} catch (unreadable) {
				answer.destroy();
				fail(new Error(`${url} answered with something HTTP cannot carry`, { cause: unreadable }));
			}
		});

		const give = () => call.destroy(new Error(`${url} took longer than allowed`));
		signal.addEventListener("abort", give, { once: true });
		call.on("close", () => signal.removeEventListener("abort", give));
		call.on("error", fail);

		if (sent.body !== undefined) {
			call.write(sent.body);
		}
		call.end();
	});
};

function pinning(
	request: typeof import("node:https").request,
	options: RequestOptions,
	answered: (answer: IncomingMessage) => void,
): ClientRequest {
	try {
		return request(options, answered);
	} catch (refused: unknown) {
		throw (refused as { code?: unknown }).code === CANNOT_PIN
			? new PlainFetchNeededError(refused)
			: refused;
	}
}

function reaching(
	asked: URL,
	sent: Parameters<Send>[1],
	at: readonly Verified[],
	first: Verified,
): RequestOptions {
	return {
		host: asked.hostname,
		servername: asked.hostname,
		port: asked.port === "" ? HTTPS_PORT : Number(asked.port),
		path: `${asked.pathname}${asked.search}`,
		method: sent.method ?? "GET",
		headers: { ...sent.headers, host: asked.host },
		agent: false,
		lookup: (_name, options, done) => {
			if (options.all === true) {
				done(
					null,
					at.map((one) => ({ ...one })),
				);
			} else {
				done(null, first.address, first.family);
			}
		},
	};
}

function headersOf(raw: IncomingHttpHeaders): Headers {
	const headers = new Headers();
	for (const [name, value] of Object.entries(raw)) {
		if (Array.isArray(value)) {
			for (const one of value) {
				headers.append(name, one);
			}
		} else if (value !== undefined) {
			headers.set(name, value);
		}
	}

	return headers;
}
