import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated, isSameOriginRequest } from "@/lib/admin-auth";
import {
  RegistrationUpdateSchema,
  type RegistrationRecord,
} from "@/lib/site-data-schema";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const DeleteIdSchema = z.string().uuid("Ungültige Anmeldungs-ID.");

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { ok: false, error: "Nicht autorisiert." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        registrations: [] as RegistrationRecord[],
        supabaseConfigured: false,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabase
    .from("registrations")
    .select(
      "id, booking_ref, status, license_class_id, license_class_label, holiday_course, first_name, last_name, birth_date, email, phone, start_month, notes, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anmeldungen konnten gerade nicht geladen werden.",
      },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      registrations: (data ?? []) as RegistrationRecord[],
      supabaseConfigured: isSupabaseConfigured(),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfragequelle." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { ok: false, error: "Nicht autorisiert." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase ist nicht konfiguriert." },
      { status: 503, headers: NO_STORE_HEADERS },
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

  const parsed = RegistrationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Ungültige Eingabedaten.",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updateFields: Partial<Pick<RegistrationRecord, "status" | "notes">> = {};
  if (parsed.data.status !== undefined) {
    updateFields.status = parsed.data.status;
  }
  if (parsed.data.notes !== undefined) {
    updateFields.notes = parsed.data.notes;
  }

  const { data, error } = await supabase
    .from("registrations")
    .update(updateFields)
    .eq("id", parsed.data.id)
    .select(
      "id, booking_ref, status, license_class_id, license_class_label, holiday_course, first_name, last_name, birth_date, email, phone, start_month, notes, created_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Aktualisierung fehlgeschlagen." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  if (!data) {
    return NextResponse.json(
      { ok: false, error: "Anmeldung nicht gefunden." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { ok: true, registration: data as RegistrationRecord },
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

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { ok: false, error: "Nicht autorisiert." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase ist nicht konfiguriert." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const url = new URL(request.url);
  let idCandidate: unknown = url.searchParams.get("id");

  if (!idCandidate) {
    try {
      const body = (await request.json()) as { id?: unknown };
      idCandidate = body?.id;
    } catch {
      idCandidate = null;
    }
  }

  const parsedId = DeleteIdSchema.safeParse(idCandidate);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false, error: "Ungültige oder fehlende Anmeldungs-ID." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { error } = await supabase
    .from("registrations")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Löschen fehlgeschlagen." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { ok: true, id: parsedId.data },
    { headers: NO_STORE_HEADERS },
  );
}
