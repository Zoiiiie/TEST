import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const projectUrl = Deno.env.get("SUPABASE_URL");
const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
const publishableKey = keys.default;
const allowedOrigins = new Set([
  "https://zoiiiie.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

function response(body: string, status: number, origin: string | null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "POST, OPTIONS",
    "vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) headers.set("access-control-allow-origin", origin);
  // Fetch preflights use 204, and the Fetch API forbids a response body for
  // null-body statuses (204/205/304). Pass null so Deno does not throw.
  return new Response(status === 204 ? null : body, { status, headers });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") return response("", 204, origin);
  if (request.method !== "POST") return response(JSON.stringify({ error: "method not allowed" }), 405, origin);
  if (origin && !allowedOrigins.has(origin)) return response(JSON.stringify({ error: "origin not allowed" }), 403, origin);
  if (!projectUrl || !publishableKey) return response(JSON.stringify({ error: "gateway is not configured" }), 500, origin);

  let input: { path?: string; method?: string; body?: unknown; prefer?: string };
  try { input = await request.json(); }
  catch { return response(JSON.stringify({ error: "invalid JSON" }), 400, origin); }

  const method = String(input.method || "GET").toUpperCase();
  const path = String(input.path || "");
  if (!/^\/(auth\/v1|rest\/v1)\//.test(path) || !["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    return response(JSON.stringify({ error: "unsupported upstream route" }), 400, origin);
  }

  const upstreamUrl = new URL(path, projectUrl);
  if (upstreamUrl.origin !== new URL(projectUrl).origin) return response(JSON.stringify({ error: "invalid upstream origin" }), 400, origin);
  const headers = new Headers({ apikey: publishableKey });
  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  if (input.body !== undefined) headers.set("content-type", "application/json");
  if (input.prefer) headers.set("prefer", input.prefer);
  if (path === "/rest/v1/rpc/get_daily_map_legacy_sync" || path === "/rest/v1/rpc/save_daily_map_legacy_sync") {
    const syncId = typeof input.body === "object" && input.body !== null ? (input.body as Record<string, unknown>).p_sync_id : null;
    if (typeof syncId === "string" && /^[a-f0-9]{64}$/.test(syncId)) headers.set("x-daily-map-sync-id", syncId);
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body: input.body === undefined || method === "GET" || method === "HEAD" ? undefined : JSON.stringify(input.body),
    });
    const text = await upstream.text();
    return response(text || "null", upstream.status === 204 ? 200 : upstream.status, origin);
  } catch {
    return response(JSON.stringify({ error: "upstream request failed" }), 502, origin);
  }
});
