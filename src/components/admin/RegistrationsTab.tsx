"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  Database,
  GraduationCap,
  Inbox,
  Mail,
  Phone,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import {
  REGISTRATION_STATUSES,
  type RegistrationRecord,
  type RegistrationStatus,
} from "@/lib/site-data-schema";

export type RegistrationFilter = "alle" | RegistrationStatus;

interface RegistrationsTabProps {
  registrations: RegistrationRecord[];
  supabaseConfigured: boolean;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onUpdated: (updated: RegistrationRecord) => void;
  onDeleted: (id: string) => void;
  onNotify: (type: "success" | "error", message: string) => void;
}

const STATUS_LABELS: Record<RegistrationStatus, string> = {
  neu: "Neu",
  kontaktiert: "Kontaktiert",
  angemeldet: "Angemeldet",
  archiviert: "Archiviert",
};

const STATUS_BADGE_STYLES: Record<RegistrationStatus, string> = {
  neu: "bg-[#FE7D21]/15 text-[#C85606] border-[#FE7D21]/35",
  kontaktiert: "bg-sky-500/12 text-sky-800 border-sky-500/30",
  angemeldet: "bg-emerald-500/15 text-emerald-800 border-emerald-500/30",
  archiviert: "bg-[#111111]/8 text-[#757575] border-[#111111]/15",
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatBirthDateWithAge(isoDate: string | null | undefined): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return "Nicht angegeben";
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
    age -= 1;
  }
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  return `${dd}.${mm}.${y} (${age} J.)`;
}

function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned || phone}`;
}

interface RegistrationCardProps {
  item: RegistrationRecord;
  onUpdated: (updated: RegistrationRecord) => void;
  onDeleted: (id: string) => void;
  onNotify: (type: "success" | "error", message: string) => void;
}

function RegistrationCard({
  item,
  onUpdated,
  onDeleted,
  onNotify,
}: RegistrationCardProps) {
  const [status, setStatus] = useState<RegistrationStatus>(item.status);
  const [notes, setNotes] = useState<string>(item.notes ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isDirty = status !== item.status || notes !== (item.notes ?? "");

  async function handleSave() {
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          status,
          notes,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        registration?: RegistrationRecord;
      };
      if (!response.ok || !data.registration) {
        onNotify(
          "error",
          data.error ?? "Anmeldung konnte nicht aktualisiert werden.",
        );
        return;
      }
      onUpdated(data.registration);
      setStatus(data.registration.status);
      setNotes(data.registration.notes ?? "");
      onNotify(
        "success",
        `Anmeldung ${data.registration.booking_ref} aktualisiert.`,
      );
    } catch {
      onNotify("error", "Netzwerkfehler beim Aktualisieren der Anmeldung.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      const response = await fetch(
        `/api/admin/registrations?id=${encodeURIComponent(item.id)}`,
        {
          method: "DELETE",
        },
      );
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        onNotify("error", data.error ?? "Anmeldung konnte nicht gelöscht werden.");
        return;
      }
      onDeleted(item.id);
      onNotify("success", `Anmeldung ${item.booking_ref} wurde gelöscht.`);
    } catch {
      onNotify("error", "Netzwerkfehler beim Löschen der Anmeldung.");
    } finally {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <article className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#111111]/10 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#111111] px-3 py-1 text-xs font-semibold tracking-wider text-[#ECF0F1] tabular-nums">
              {item.booking_ref}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[item.status]}`}
            >
              {STATUS_LABELS[item.status]}
            </span>
            <span className="text-xs text-[#757575] tabular-nums">
              {formatDateTime(item.created_at)}
            </span>
          </div>
          <h3 className="font-display text-xl tracking-wide text-[#111111] uppercase sm:text-2xl">
            {item.first_name} {item.last_name}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildTelHref(item.phone)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#FE7D21] hover:bg-[#FE7D21] hover:text-[#FFFFFF] tabular-nums"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {item.phone}
          </a>
          <a
            href={`mailto:${item.email}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-[#ECF0F1]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {item.email}
          </a>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            <GraduationCap className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
            Führerscheinklasse
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {item.license_class_label}
          </p>
        </div>
        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            <Calendar className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
            Ferienkurs / Theorie
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {item.holiday_course}
          </p>
        </div>
        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            Geburtsdatum
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111] tabular-nums">
            {formatBirthDateWithAge(item.birth_date)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            Wunsch-Start
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {item.start_month}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[200px_1fr]">
        <div>
          <label
            htmlFor={`status-${item.id}`}
            className="mb-1.5 block text-xs font-semibold tracking-wider text-[#757575] uppercase"
          >
            Status
          </label>
          <select
            id={`status-${item.id}`}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as RegistrationStatus)
            }
            className="w-full rounded-xl border border-[#111111]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm font-medium text-[#111111] focus:border-[#FE7D21] focus:outline-none"
          >
            {REGISTRATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`notes-${item.id}`}
            className="mb-1.5 block text-xs font-semibold tracking-wider text-[#757575] uppercase"
          >
            Notizen (intern / Schülerhinweis)
          </label>
          <textarea
            id={`notes-${item.id}`}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Interne Notizen zu Rückruf, Unterlagen oder Termin..."
            className="w-full rounded-xl border border-[#111111]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-4">
        <div>
          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-red-700">
                Anmeldung dauerhaft löschen?
              </span>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? "Löscht..." : "Ja, löschen"}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
                className="inline-flex items-center rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-1.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#E2E7E9]"
              >
                Abbrechen
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Löschen
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={isSaving || !isDirty}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSaving ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Speichert...
            </>
          ) : isDirty ? (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Status & Notiz speichern
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Gespeichert
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export function RegistrationsTab({
  registrations,
  supabaseConfigured,
  isLoading,
  onRefresh,
  onUpdated,
  onDeleted,
  onNotify,
}: RegistrationsTabProps) {
  const [filter, setFilter] = useState<RegistrationFilter>("alle");

  const counts: Record<RegistrationFilter, number> = {
    alle: registrations.length,
    neu: registrations.filter((r) => r.status === "neu").length,
    kontaktiert: registrations.filter((r) => r.status === "kontaktiert").length,
    angemeldet: registrations.filter((r) => r.status === "angemeldet").length,
    archiviert: registrations.filter((r) => r.status === "archiviert").length,
  };

  const filtered =
    filter === "alle"
      ? registrations
      : registrations.filter((item) => item.status === filter);

  const filterItems: Array<{ id: RegistrationFilter; label: string }> = [
    { id: "alle", label: "Alle" },
    { id: "neu", label: "Neu" },
    { id: "kontaktiert", label: "Kontaktiert" },
    { id: "angemeldet", label: "Angemeldet" },
    { id: "archiviert", label: "Archiviert" },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Anmeldungen & Posteingang
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Online-Voranmeldungen direkt prüfen, Status pflegen und Schüler
            kontaktieren.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => {
            void onRefresh();
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-[#ECF0F1] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Aktualisieren
        </button>
      </div>

      {!supabaseConfigured && (
        <div className="rounded-[24px] border border-[#FE7D21]/35 bg-[#FFFFFF] p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FE7D21]/15 text-[#FE7D21]">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-lg tracking-wide text-[#111111] uppercase">
                Supabase noch nicht verbunden (Vorschau-Modus)
              </h3>
              <p className="mt-1 text-sm text-[#757575]">
                Sobald <code className="font-mono text-[#111111]">SUPABASE_URL</code>{" "}
                und{" "}
                <code className="font-mono text-[#111111]">
                  SUPABASE_SERVICE_ROLE_KEY
                </code>{" "}
                gesetzt sind, erscheinen hier alle eingehenden Online-Anmeldungen
                in Echtzeit.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {filterItems.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-colors ${
                active
                  ? "bg-[#111111] text-[#ECF0F1]"
                  : "border border-[#111111]/10 bg-[#FFFFFF] text-[#111111] hover:border-[#111111]/30"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                  active
                    ? item.id === "neu" && counts.neu > 0
                      ? "bg-[#FE7D21] text-[#FFFFFF]"
                      : "bg-[#FFFFFF]/15 text-[#ECF0F1]"
                    : item.id === "neu" && counts.neu > 0
                      ? "bg-[#FE7D21] text-[#FFFFFF]"
                      : "bg-[#ECF0F1] text-[#757575]"
                }`}
              >
                {counts[item.id]}
              </span>
            </button>
          );
        })}
      </div>

      {isLoading && registrations.length === 0 ? (
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-10 text-center text-sm text-[#757575]">
          Anmeldungen werden geladen...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECF0F1] text-[#757575]">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-xl tracking-wide text-[#111111] uppercase">
            Keine Anmeldungen in dieser Ansicht
          </h3>
          <p className="mt-1 text-sm text-[#757575]">
            {filter === "alle"
              ? "Aktuell liegen noch keine Online-Anmeldungen vor."
              : `Es gibt derzeit keine Einträge mit dem Status „${STATUS_LABELS[filter]}“.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <RegistrationCard
              key={item.id}
              item={item}
              onUpdated={onUpdated}
              onDeleted={onDeleted}
              onNotify={onNotify}
            />
          ))}
        </div>
      )}
    </section>
  );
}
