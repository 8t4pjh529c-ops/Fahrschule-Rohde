import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkLoginRateLimit,
  clearAdminSessionCookie,
  clearLoginRateLimit,
  createAdminSessionCookie,
  getClientIp,
  isAdminAuthenticated,
  isAdminConfigured,
  isSameOriginRequest,
  recordFailedLoginAttempt,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/supabase-server";

const LoginBodySchema = z.object({
  password: z.string().min(1, "Bitte Passwort eingeben.").max(256),
});

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET() {
  const [authenticated, configured, supabaseConfigured] = await Promise.all([
    isAdminAuthenticated(),
    Promise.resolve(isAdminConfigured()),
    Promise.resolve(isSupabaseConfigured()),
  ]);

  return NextResponse.json(
    {
      authenticated,
      configured,
      supabaseConfigured,
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfragequelle." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Admin-Login ist nicht konfiguriert (ADMIN_PASSWORD fehlt in den Umgebungsvariablen).",
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const ip = getClientIp(request);
  const rateLimit = checkLoginRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Zu viele fehlgeschlagene Anmeldeversuche. Bitte warte ${Math.ceil(rateLimit.retryAfterSeconds / 60)} Minute(n).`,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ungültiger JSON-Body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = LoginBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Bitte gib ein Passwort ein." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    recordFailedLoginAttempt(ip);
    return NextResponse.json(
      { ok: false, error: "Passwort ist nicht korrekt." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  clearLoginRateLimit(ip);
  const cookieCreated = await createAdminSessionCookie();
  if (!cookieCreated) {
    return NextResponse.json(
      { ok: false, error: "Session-Cookie konnte nicht erstellt werden." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      configured: true,
      supabaseConfigured: isSupabaseConfigured(),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfragequelle." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  await clearAdminSessionCookie();
  return NextResponse.json(
    { ok: true, authenticated: false },
    { headers: NO_STORE_HEADERS },
  );
}
