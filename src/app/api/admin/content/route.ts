import { NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "@/lib/admin-auth";
import { getSiteContent, saveSiteContent } from "@/lib/site-content";
import { SiteContentSchema } from "@/lib/site-data-schema";
import { isSupabaseConfigured } from "@/lib/supabase-server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET() {
  const content = await getSiteContent();
  return NextResponse.json(
    {
      content,
      supabaseConfigured: isSupabaseConfigured(),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfragequelle." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { ok: false, error: "Nicht autorisiert. Bitte erneut anmelden." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Supabase ist nicht konfiguriert. Änderungen können ohne Datenbank nicht gespeichert werden.",
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ungültiger JSON-Body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const candidate =
    typeof rawBody === "object" &&
    rawBody !== null &&
    "content" in rawBody &&
    !("schoolInfo" in rawBody)
      ? (rawBody as { content: unknown }).content
      : rawBody;

  const parsed = SiteContentSchema.safeParse(candidate);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const path = firstIssue?.path.join(".") || "content";
    return NextResponse.json(
      {
        ok: false,
        error: `Ungültige Inhaltsdaten (${path}): ${firstIssue?.message ?? "Prüfe deine Eingaben."}`,
        issues: parsed.error.issues.slice(0, 10),
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = await saveSiteContent(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error ?? "Speichern fehlgeschlagen." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      content: parsed.data,
    },
    { headers: NO_STORE_HEADERS },
  );
}
