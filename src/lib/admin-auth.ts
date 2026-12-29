import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE_NAME = "rohde_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 5 * 60; // 5 minutes

const MAX_FAILED_ATTEMPTS = 8;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface RateLimitEntry {
  failedCount: number;
  resetAt: number;
}

const loginRateLimitStore = new Map<string, RateLimitEntry>();

function pruneExpiredRateLimits(now: number): void {
  if (loginRateLimitStore.size < 250) {
    return;
  }
  for (const [key, entry] of loginRateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      loginRateLimitStore.delete(key);
    }
  }
}

function getAdminPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD;
  if (!value || value.length === 0) {
    return null;
  }
  return value;
}

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret || secret.length === 0) {
    return null;
  }
  return secret;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function signExpiry(expSeconds: number, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(String(expSeconds), "utf8")
    .digest("hex");
}

function createSignedSessionToken(): { token: string; expiresAt: number } | null {
  const secret = getSessionSecret();
  if (!secret) {
    return null;
  }
  const expSeconds = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS;
  const sig = signExpiry(expSeconds, secret);
  return { token: `${expSeconds}.${sig}`, expiresAt: expSeconds * 1000 };
}

function getVerifiedSessionExpiryMs(token: string | undefined): number | null {
  if (!token) {
    return null;
  }
  const secret = getSessionSecret();
  if (!secret) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [expRaw, providedSig] = parts;
  if (!/^\d+$/.test(expRaw) || !/^[0-9a-f]{64}$/i.test(providedSig)) {
    return null;
  }

  const expSeconds = Number(expRaw);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expSeconds) || expSeconds <= nowSeconds) {
    return null;
  }

  const expectedSig = signExpiry(expSeconds, secret);
  const providedBuf = Buffer.from(providedSig, "hex");
  const expectedBuf = Buffer.from(expectedSig, "hex");

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf)
    ? expSeconds * 1000
    : null;
}

export function isAdminConfigured(): boolean {
  return getAdminPassword() !== null;
}

export function verifyAdminPassword(input: string): boolean {
  const expected = getAdminPassword();
  if (!expected || typeof input !== "string" || input.length === 0) {
    return false;
  }

  const inputHash = sha256Buffer(input);
  const expectedHash = sha256Buffer(expected);
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpiredRateLimits(now);

  const entry = loginRateLimitStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (entry) {
      loginRateLimitStore.delete(ip);
    }
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  if (entry.failedCount >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - entry.failedCount),
    retryAfterSeconds: 0,
  };
}

export function recordFailedLoginAttempt(ip: string): void {
  const now = Date.now();
  const existing = loginRateLimitStore.get(ip);

  if (!existing || existing.resetAt <= now) {
    loginRateLimitStore.set(ip, {
      failedCount: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return;
  }

  existing.failedCount += 1;
}

export function clearLoginRateLimit(ip: string): void {
  loginRateLimitStore.delete(ip);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

export async function createAdminSessionCookie(): Promise<number | null> {
  const created = createSignedSessionToken();
  if (!created) {
    return null;
  }

  const cookieStore = await cookies();
  // Session cookie (no maxAge/expires) so closing the browser automatically clears it;
  // server-side HMAC token additionally enforces the strict 5-minute TTL.
  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, created.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return created.expiresAt;
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function isSameOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();

  if (!host) {
    return false;
  }

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export async function getAdminSessionExpiryMs(): Promise<number | null> {
  if (!isAdminConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return getVerifiedSessionExpiryMs(token);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSessionExpiryMs()) !== null;
}
