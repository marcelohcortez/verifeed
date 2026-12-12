// Helpers for running inside the Android app (Capacitor WebView).
// The web build is same-origin and cookie-authenticated. The Android build has no usable cookie
// (its origin is https://localhost), so it calls the deployed API by absolute URL and sends the
// session token as a bearer header. No Capacitor import is needed: its runtime sets window.Capacitor.

export function isNative(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

// Set at build time for the phone app (VITE_API_BASE_URL=https://your-project.vercel.app). Empty on the web.
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "").replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return isNative() ? `${API_BASE}${path}` : path;
}

export function missingApiBase(): boolean {
  return isNative() && !API_BASE;
}

const TOKEN_KEY = "verifeed_token";
export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string | null) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}
