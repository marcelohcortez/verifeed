// CORS for the Android app (Capacitor WebView). The web app is same-origin and needs none of this.
// Only the app's own origins are allowed, credentials are never allowed (the app uses a bearer token),
// and extra origins can be added with CORS_ALLOWED_ORIGINS (comma-separated).
const APP_ORIGINS = ["https://localhost", "http://localhost", "capacitor://localhost"];

type Req = { method?: string; headers: Record<string, string | string[] | undefined> };
type Res = { setHeader(name: string, value: string): void; statusCode: number; end(body?: string): void };

export function allowedOrigins() {
  const extra = (process.env.CORS_ALLOWED_ORIGINS ?? "").split(",").map(o => o.trim()).filter(Boolean);
  return [...APP_ORIGINS, ...extra];
}

// Returns true when the request was a preflight and has been fully answered.
export function applyCors(req: Req, res: Res): boolean {
  const origin = req.headers.origin;
  if (typeof origin === "string" && allowedOrigins().includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "authorization, content-type, trpc-accept");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}
