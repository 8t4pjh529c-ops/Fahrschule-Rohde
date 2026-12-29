import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated, isSameOriginRequest } from "@/lib/admin-auth";
import {
  DEFAULT_TICKET_CHECKLIST,
  RegistrationUpdateSchema,
  TicketActivityEntrySchema,
  TicketChecklistSchema,
  type RegistrationRecord,
  type RegistrationStatus,
  type TicketActivityEntry,
  type TicketChecklist,
  type TicketPriority,
} from "@/lib/site-data-schema";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const DeleteIdSchema = z.string().uuid("Ungültige Anmeldungs-ID.");
const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const REGISTRATION_SELECT_COLUMNS =
  "id, booking_ref, status, priority, follow_up_date, checklist, activity_log, license_class_id, license_class_label, holiday_course, first_name, last_name, birth_date, email, phone, start_month, notes, created_at, updated_at, deleted_at";

const STATUS_DISPLAY_NAMES: Record<RegistrationStatus, string> = {
  neu: "Neu",
  kontaktiert: "Kontaktiert",
  unterlagen: "Unterlagen offen",
  angemeldet: "Angemeldet",
  archiviert: "Archiviert",
};

const PRIORITY_DISPLAY_NAMES: Record<TicketPriority, string> = {
  normal: "Normal",
  hoch: "Hoch",
  dringend: "Dringend",
};

function normalizeChecklist(raw: unknown): TicketChecklist {
  const parsed = TicketChecklistSchema.safeParse(raw);
  return parsed.success ? parsed.data : { ...DEFAULT_TICKET_CHECKLIST };
}

function normalizeActivityLog(raw: unknown): TicketActivityEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: TicketActivityEntry[] = [];
  for (const item of raw) {
    const parsed = TicketActivityEntrySchema.safeParse(item);
    if (parsed.success) {
      entries.push(parsed.data);
    }
  }
  return entries.slice(-100);
}

function normalizeRow(row: Record<string, unknown>): RegistrationRecord {
  const createdAt = String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    booking_ref: String(row.booking_ref ?? ""),
    status: (row.status as RegistrationStatus) ?? "neu",
    priority: (row.priority as TicketPriority) ?? "normal",
    follow_up_date:
      typeof row.follow_up_date === "string" && row.follow_up_date.length > 0
        ? row.follow_up_date
        : null,
    checklist: normalizeChecklist(row.checklist),
    activity_log: normalizeActivityLog(row.activity_log),
    license_class_id: String(row.license_class_id ?? ""),
    license_class_label: String(row.license_class_label ?? ""),
    holiday_course: String(row.holiday_course ?? ""),
    first_name: String(row.first_name ?? ""),
    last_name: String(row.last_name ?? ""),
    birth_date:
      typeof row.birth_date === "string" && row.birth_date.length > 0
        ? row.birth_date
        : null,
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    start_month: String(row.start_month ?? ""),
    notes: String(row.notes ?? ""),
    created_at: createdAt,
    updated_at: String(row.updated_at ?? createdAt),
    deleted_at:
      typeof row.deleted_at === "string" && row.deleted_at.length > 0
        ? row.deleted_at
        : null,
  };
}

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

  // Automatically purge trashed registrations older than 30 days
  const purgeCutoffIso = new Date(Date.now() - TRASH_RETENTION_MS).toISOString();
  await supabase
    .from("registrations")
    .delete()
    .not("deleted_at", "is", null)
    .lt("deleted_at", purgeCutoffIso);

  const { data, error } = await supabase
    .from("registrations")
    .select(REGISTRATION_SELECT_COLUMNS)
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

  const registrations = (data ?? []).map((row) =>
    normalizeRow(row as unknown as Record<string, unknown>),
  );

  return NextResponse.json(
    {
      registrations,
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

  const { data: existingRow, error: fetchError } = await supabase
    .from("registrations")
    .select(REGISTRATION_SELECT_COLUMNS)
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { ok: false, error: "Ticket konnte nicht geladen werden." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  if (!existingRow) {
    return NextResponse.json(
      { ok: false, error: "Ticket nicht gefunden." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const existing = normalizeRow(existingRow as unknown as Record<string, unknown>);
  const nowIso = new Date().toISOString();
  const nextActivityLog: TicketActivityEntry[] = [...existing.activity_log];

  const updateFields: Record<string, unknown> = {
    updated_at: nowIso,
  };

  if (parsed.data.status !== undefined && parsed.data.status !== existing.status) {
    updateFields.status = parsed.data.status;
    nextActivityLog.push({
      id: crypto.randomUUID(),
      at: nowIso,
      type: "status",
      text: `Status geändert: ${STATUS_DISPLAY_NAMES[existing.status]} → ${STATUS_DISPLAY_NAMES[parsed.data.status]}`,
    });
  }

  if (parsed.data.priority !== undefined && parsed.data.priority !== existing.priority) {
    updateFields.priority = parsed.data.priority;
    nextActivityLog.push({
      id: crypto.randomUUID(),
      at: nowIso,
      type: "system",
      text: `Priorität geändert: ${PRIORITY_DISPLAY_NAMES[existing.priority]} → ${PRIORITY_DISPLAY_NAMES[parsed.data.priority]}`,
    });
  }

  if (parsed.data.follow_up_date !== undefined) {
    const normalizedFollowUp =
      parsed.data.follow_up_date === "" || parsed.data.follow_up_date === null
        ? null
        : parsed.data.follow_up_date;
    updateFields.follow_up_date = normalizedFollowUp;
  }

  if (parsed.data.checklist !== undefined) {
    updateFields.checklist = parsed.data.checklist;
  }

  if (parsed.data.notes !== undefined) {
    updateFields.notes = parsed.data.notes;
  }

  if (parsed.data.addNote !== undefined) {
    nextActivityLog.push({
      id: crypto.randomUUID(),
      at: nowIso,
      type: "note",
      text: parsed.data.addNote,
    });
  }

  if (parsed.data.restore === true && existing.deleted_at !== null) {
    updateFields.deleted_at = null;
    nextActivityLog.push({
      id: crypto.randomUUID(),
      at: nowIso,
      type: "system",
      text: "Aus dem Papierkorb wiederhergestellt",
    });
  }

  updateFields.activity_log = nextActivityLog.slice(-100);

  const { data, error } = await supabase
    .from("registrations")
    .update(updateFields)
    .eq("id", parsed.data.id)
    .select(REGISTRATION_SELECT_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: "Aktualisierung fehlgeschlagen." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      registration: normalizeRow(data as unknown as Record<string, unknown>),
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
  const permanent = url.searchParams.get("permanent") === "true";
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

  if (permanent) {
    // Only permanently delete records already inside the 30-day trash
    const { error } = await supabase
      .from("registrations")
      .delete()
      .eq("id", parsedId.data)
      .not("deleted_at", "is", null);

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Endgültiges Löschen fehlgeschlagen." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true, id: parsedId.data, permanent: true },
      { headers: NO_STORE_HEADERS },
    );
  }

  // Soft delete: move to 30-day trash
  const { data: existingRow, error: fetchError } = await supabase
    .from("registrations")
    .select(REGISTRATION_SELECT_COLUMNS)
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError || !existingRow) {
    return NextResponse.json(
      { ok: false, error: "Ticket nicht gefunden." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const existing = normalizeRow(existingRow as unknown as Record<string, unknown>);
  const nowIso = new Date().toISOString();
  const nextLog: TicketActivityEntry[] = [
    ...existing.activity_log,
    {
      id: crypto.randomUUID(),
      at: nowIso,
      type: "system" as const,
      text: "In den Papierkorb verschoben (30 Tage wiederherstellbar)",
    },
  ].slice(-100);

  const { data: trashedRow, error: trashError } = await supabase
    .from("registrations")
    .update({
      deleted_at: nowIso,
      updated_at: nowIso,
      activity_log: nextLog,
    })
    .eq("id", parsedId.data)
    .select(REGISTRATION_SELECT_COLUMNS)
    .maybeSingle();

  if (trashError || !trashedRow) {
    return NextResponse.json(
      { ok: false, error: "Verschieben in den Papierkorb fehlgeschlagen." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: parsedId.data,
      softDeleted: true,
      registration: normalizeRow(trashedRow as unknown as Record<string, unknown>),
    },
    { headers: NO_STORE_HEADERS },
  );
}
