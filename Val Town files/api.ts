// HTTP val: returns the latest non-expired OTP to the browser extension.
// Learn more: https://docs.val.town/vals/http/
import { getLatestOtp } from "./db.ts";

// When ANY CORS header is set, Val Town stops adding its defaults — so we set
// the full set ourselves here.
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Auth-Token",
  "Access-Control-Max-Age": "86400",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

export default async function (req: Request): Promise<Response> {
  // Preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "GET") {
    return json({ error: "Method not allowed" }, 405);
  }

  // Optional shared-secret gate. If OTP_API_TOKEN is set, callers must supply it
  // via the `X-Auth-Token` header or `?token=` query param. This keeps the
  // public endpoint from leaking codes to anyone who guesses the URL.
  const requiredToken = Deno.env.get("OTP_API_TOKEN");
  if (requiredToken) {
    const url = new URL(req.url);
    const provided = req.headers.get("X-Auth-Token") ??
      req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ??
      url.searchParams.get("token");
    if (provided !== requiredToken) {
      return json({ error: "Unauthorized" }, 401);
    }
  }

  const latest = await getLatestOtp();
  if (!latest) {
    return json({ code: null, message: "No active OTP" }, 404);
  }

  return json({
    code: latest.code,
    sender: latest.sender,
    subject: latest.subject,
    createdAt: latest.created_at,
    expiresInMs: latest.expires_in_ms,
  });
}
