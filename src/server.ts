import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { getSpotlightWallpapers } from "./lib/spotlight-wallpapers";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const DEFAULT_LOVABLE_PREVIEW_HOST = "id-preview--1e670376-9939-4dbd-a73b-ab4782a777e4.lovable.app";

async function proxyLovableAsset(request: Request, url: URL): Promise<Response> {
  const previewHost = process.env["LOVABLE_PREVIEW_HOST"]?.trim() || DEFAULT_LOVABLE_PREVIEW_HOST;
  const upstreamUrl = `https://${previewHost}${url.pathname}${url.search}`;
  const upstream = await fetch(upstreamUrl, {
    method: request.method,
    headers: {
      accept: request.headers.get("accept") || "image/*,*/*;q=0.8",
    },
  });

  const headers = new Headers();
  const forwardHeaders = [
    "content-type",
    "cache-control",
    "etag",
    "last-modified",
    "accept-ranges",
  ];
  for (const name of forwardHeaders) {
    const val = upstream.headers.get(name);
    if (val) headers.set(name, val);
  }
  headers.set("access-control-allow-origin", "*");

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (
        url.pathname.startsWith("/__l5e/assets-v1/") &&
        (request.method === "GET" || request.method === "HEAD")
      ) {
        return await proxyLovableAsset(request, url);
      }
      if (url.pathname === "/api/spotlight-wallpapers") {
        const forceRefresh = url.searchParams.get("refresh") === "1";
        const payload = await getSpotlightWallpapers(forceRefresh);
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
