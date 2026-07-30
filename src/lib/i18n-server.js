import { cookies } from "next/headers";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, LOCALE_COOKIE } from "@/lib/i18n";

function normalizeLocale(locale) {
  return SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
}

/**
 * Parse locale from a raw Cookie header value.
 */
export function resolveLocaleFromCookieHeader(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return DEFAULT_LOCALE;
  }

  const cookiePairs = cookieHeader.split(";");
  for (const pair of cookiePairs) {
    const [rawKey, ...rest] = pair.trim().split("=");
    if (rawKey !== LOCALE_COOKIE) continue;
    const value = rest.join("=").trim();
    return normalizeLocale(value);
  }

  return DEFAULT_LOCALE;
}

/**
 * Resolve locale from a Request-like object (e.g. better-auth callback request).
 */
export function resolveLocaleFromRequest(request) {
  const headerGetter = request?.headers?.get;

  if (typeof headerGetter === "function") {
    const cookieHeader = headerGetter.call(request.headers, "cookie");
    return resolveLocaleFromCookieHeader(cookieHeader);
  }

  const cookieHeader = request?.headers?.cookie;
  return resolveLocaleFromCookieHeader(cookieHeader);
}

/**
 * Server-side helper — resolves the active locale from the cookie.
 * Safe to call in Server Components and Route Handlers only.
 */
export async function getLocale() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  return normalizeLocale(raw);
}
