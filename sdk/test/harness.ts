import { vi } from "vitest";

export type Routes = Record<string, (init?: RequestInit) => Response>;

export interface FetchCall {
  url: string;
  init: RequestInit | undefined;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function stubFetch(routes: Routes): FetchCall[] {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const route = routes[url];
      if (route === undefined) throw new Error(`nothing is mounted at ${url}`);
      return route(init);
    }),
  );
  return calls;
}
