"use client";

import { useState, type FormEvent } from "react";
import {
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  FileCheck2,
  Flag,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Trash2,
  User,
} from "lucide-react";
import {
  REGISTRATION_STATUSES,
  TICKET_PRIORITIES,
  type RegistrationRecord,
  type RegistrationStatus,
  type TicketChecklist,
  type TicketPriority,
} from "@/lib/site-data-schema";
import {
  CHECKLIST_ITEMS,
  PRIORITY_META,
  STATUS_META,
  addDaysIsoLocal,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  countChecklistDone,
  formatBirthDateWithAge,
  formatDateTime,
  formatShortDate,
  getFollowUpState,
} from "@/components/admin/ticket-utils";

export interface TicketPatchPayload {
  id: string;
  status?: RegistrationStatus;
  priority?: TicketPriority;
  follow_up_date?: string | null;
  checklist?: TicketChecklist;
  notes?: string;
  addNote?: string;
}

interface TicketDetailPanelProps {
  ticket: RegistrationRecord;
  isBusy: boolean;
  onPatch: (payload: TicketPatchPayload, successMsg?: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<void>;
}

export function TicketDetailPanel({
  ticket,
  isBusy,
  onPatch,
  onDelete,
}: TicketDetailPanelProps) {
  const [noteInput, setNoteInput] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const checklistDone = countChecklistDone(ticket.checklist);
  const checklistPct = Math.round((checklistDone / CHECKLIST_ITEMS.length) * 100);
  const followUpState = getFollowUpState(ticket.follow_up_date, ticket.status);

  async function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || isBusy) return;
    const ok = await onPatch(
      { id: ticket.id, addNote: trimmed },
      "Notiz zum Ticket hinzugefügt.",
    );
    if (ok) {
      setNoteInput("");
    }
  }

  function handleToggleChecklist(key: keyof TicketChecklist) {
    if (isBusy) return;
    const nextChecklist: TicketChecklist = {
      ...ticket.checklist,
      [key]: !ticket.checklist[key],
    };
    void onPatch({ id: ticket.id, checklist: nextChecklist });
  }

  const timeline = [...ticket.activity_log].reverse();

  return (
    <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-5 sm:p-6">
      {/* Top Identity Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#111111]/10 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#111111] px-3 py-1 text-xs font-semibold tracking-wider text-[#ECF0F1] tabular-nums">
              {ticket.booking_ref}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_META[ticket.status].badgeClass}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${STATUS_META[ticket.status].dotClass}`}
              />
              {STATUS_META[ticket.status].label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_META[ticket.priority].badgeClass}`}
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              {PRIORITY_META[ticket.priority].label}
            </span>
          </div>

          <h3 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            {ticket.first_name} {ticket.last_name}
          </h3>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#757575]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <User className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
              Geb.: {formatBirthDateWithAge(ticket.birth_date)}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Eingegangen: {formatDateTime(ticket.created_at)}
            </span>
          </p>
        </div>

        {/* 1-Click Communication Templates */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildWhatsAppHref(ticket)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#FE7D21]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            WhatsApp
          </a>
          <a
            href={buildTelHref(ticket.phone)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#FE7D21] hover:bg-[#FE7D21] hover:text-[#FFFFFF] tabular-nums"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {ticket.phone}
          </a>
          <a
            href={buildMailtoHref(ticket)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-[#ECF0F1]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            E-Mail-Vorlage
          </a>
        </div>
      </div>

      {/* Status Pipeline Stepper */}
      <div className="mt-5">
        <p className="mb-2 text-[11px] font-bold tracking-wider text-[#757575] uppercase">
          Ticket-Status (1-Klick-Wechsel)
        </p>
        <div className="flex flex-wrap gap-2">
          {REGISTRATION_STATUSES.map((statusOption) => {
            const active = ticket.status === statusOption;
            return (
              <button
                key={statusOption}
                type="button"
                disabled={isBusy}
                onClick={() => {
                  if (!active) {
                    void onPatch(
                      { id: ticket.id, status: statusOption },
                      `Status auf „${STATUS_META[statusOption].label}“ geändert.`,
                    );
                  }
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  active
                    ? "bg-[#111111] text-[#ECF0F1] shadow-xs"
                    : "border border-[#111111]/12 bg-[#ECF0F1]/70 text-[#111111] hover:border-[#FE7D21] hover:bg-[#FE7D21]/10"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${STATUS_META[statusOption].dotClass}`}
                />
                {STATUS_META[statusOption].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Course Info + Priority + Follow-up */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            <GraduationCap className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
            Führerscheinklasse
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {ticket.license_class_label}
          </p>
        </div>

        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            <Calendar className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
            Ferienkurs / Theorie
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {ticket.holiday_course}
          </p>
        </div>

        <div className="rounded-2xl bg-[#ECF0F1]/70 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-wider text-[#757575] uppercase">
            Wunsch-Start &amp; E-Mail
          </p>
          <p className="mt-1 text-sm font-semibold text-[#111111]">
            {ticket.start_month}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#757575]">{ticket.email}</p>
        </div>
      </div>

      {/* Priority & Follow-up Row */}
      <div className="mt-4 grid gap-4 rounded-2xl border border-[#111111]/10 bg-[#ECF0F1]/40 p-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[11px] font-bold tracking-wider text-[#757575] uppercase">
            Priorität
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TICKET_PRIORITIES.map((prio) => {
              const active = ticket.priority === prio;
              return (
                <button
                  key={prio}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (!active) {
                      void onPatch(
                        { id: ticket.id, priority: prio },
                        `Priorität auf „${PRIORITY_META[prio].label}“ gesetzt.`,
                      );
                    }
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    active
                      ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                      : "border-[#111111]/12 bg-[#FFFFFF] text-[#111111] hover:border-[#FE7D21]"
                  }`}
                >
                  {PRIORITY_META[prio].label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor={`followup-${ticket.id}`}
              className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#757575] uppercase"
            >
              <CalendarClock className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
              Wiedervorlage
            </label>
            {followUpState === "overdue" && (
              <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF] uppercase">
                Überfällig
              </span>
            )}
            {followUpState === "today" && (
              <span className="rounded-full bg-[#FE7D21] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF] uppercase">
                Heute fällig
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id={`followup-${ticket.id}`}
              type="date"
              disabled={isBusy}
              value={ticket.follow_up_date ?? ""}
              onChange={(e) => {
                void onPatch(
                  { id: ticket.id, follow_up_date: e.target.value || null },
                  e.target.value
                    ? `Wiedervorlage auf ${formatShortDate(e.target.value)} gesetzt.`
                    : "Wiedervorlage entfernt.",
                );
              }}
              className="h-9 rounded-xl border border-[#111111]/15 bg-[#FFFFFF] px-3 text-xs font-semibold text-[#111111] tabular-nums focus:border-[#FE7D21] focus:outline-none"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void onPatch(
                  { id: ticket.id, follow_up_date: addDaysIsoLocal(1) },
                  "Wiedervorlage auf morgen gesetzt.",
                )
              }
              className="cursor-pointer rounded-full border border-[#111111]/12 bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-semibold text-[#111111] hover:border-[#FE7D21]"
            >
              Morgen
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void onPatch(
                  { id: ticket.id, follow_up_date: addDaysIsoLocal(3) },
                  "Wiedervorlage auf +3 Tage gesetzt.",
                )
              }
              className="cursor-pointer rounded-full border border-[#111111]/12 bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-semibold text-[#111111] hover:border-[#FE7D21]"
            >
              +3 Tage
            </button>
            {ticket.follow_up_date && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  void onPatch(
                    { id: ticket.id, follow_up_date: null },
                    "Wiedervorlage entfernt.",
                  )
                }
                className="cursor-pointer text-[11px] font-semibold text-[#757575] underline hover:text-red-600"
              >
                Leeren
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Documents Checklist */}
      <div className="mt-5 rounded-2xl border border-[#111111]/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#111111] uppercase">
            <FileCheck2 className="h-4 w-4 text-[#FE7D21]" aria-hidden="true" />
            Unterlagen-Checkliste
          </p>
          <span className="text-xs font-bold text-[#111111] tabular-nums">
            {checklistDone} / {CHECKLIST_ITEMS.length} erledigt ({checklistPct} %)
          </span>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF0F1]">
          <div
            className="h-full rounded-full bg-[#FE7D21] transition-all duration-300"
            style={{ width: `${checklistPct}%` }}
          />
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CHECKLIST_ITEMS.map((doc) => {
            const checked = ticket.checklist[doc.key];
            return (
              <button
                key={doc.key}
                type="button"
                disabled={isBusy}
                onClick={() => handleToggleChecklist(doc.key)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-50 ${
                  checked
                    ? "border-emerald-500/35 bg-emerald-500/10 text-[#111111]"
                    : "border-[#111111]/10 bg-[#ECF0F1]/55 text-[#111111] hover:border-[#FE7D21]"
                }`}
              >
                {checked ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="h-4 w-4 shrink-0 text-[#757575]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold ${
                      checked ? "line-through opacity-75" : ""
                    }`}
                  >
                    {doc.label}
                  </p>
                  <p className="truncate text-[11px] text-[#757575]">{doc.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Activity & Notes Timeline */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-bold tracking-wider text-[#111111] uppercase">
          Notizen &amp; Ticket-Verlauf
        </p>

        <form onSubmit={handleAddNote} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Neue Notiz eintragen (z. B. Rückruf erfolgt, Sehtest fehlt noch)..."
            maxLength={1500}
            className="h-11 flex-1 rounded-xl border border-[#111111]/15 bg-[#ECF0F1]/50 px-3.5 text-sm text-[#111111] placeholder:text-[#757575]/80 focus:border-[#FE7D21] focus:bg-[#FFFFFF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isBusy || noteInput.trim().length === 0}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#111111] px-5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Notiz speichern
          </button>
        </form>

        {ticket.notes && (
          <div className="mt-3 rounded-xl border border-[#FE7D21]/25 bg-[#FE7D21]/8 px-3.5 py-2.5 text-xs text-[#111111]">
            <span className="font-bold text-[#C85606]">Hinweis: </span>
            {ticket.notes}
          </div>
        )}

        <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
          {timeline.length === 0 ? (
            <p className="rounded-xl bg-[#ECF0F1]/60 px-3.5 py-3 text-xs text-[#757575]">
              Noch keine Einträge im Verlauf. Statuswechsel und deine Notizen
              werden hier automatisch mit Zeitstempel protokolliert.
            </p>
          ) : (
            timeline.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  entry.type === "note"
                    ? "border-[#111111]/12 bg-[#FFFFFF]"
                    : "border-transparent bg-[#ECF0F1]/70 text-[#555555]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-[#757575]">
                    {entry.type === "note"
                      ? "Notiz"
                      : entry.type === "status"
                        ? "Statuswechsel"
                        : "System"}
                  </span>
                  <span className="text-[11px] text-[#757575] tabular-nums">
                    {formatDateTime(entry.at)}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[#111111]">
                  {entry.text}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer Danger Zone */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#757575]">
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Änderungen werden sofort gespeichert
        </span>

        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-red-700">
              Ticket dauerhaft löschen?
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                void onDelete(ticket.id).finally(() => setConfirmDelete(false));
              }}
              className="cursor-pointer rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-red-700 disabled:opacity-50"
            >
              Ja, löschen
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDelete(false)}
              className="cursor-pointer rounded-full border border-[#111111]/15 bg-[#ECF0F1] px-3.5 py-1.5 text-xs font-semibold text-[#111111]"
            >
              Abbrechen
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Ticket löschen
          </button>
        )}
      </div>
    </div>
  );
}
