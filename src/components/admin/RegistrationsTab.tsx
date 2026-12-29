"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  Columns3,
  Database,
  Download,
  FileCheck2,
  Flag,
  Inbox,
  LayoutList,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  REGISTRATION_STATUSES,
  type RegistrationRecord,
  type RegistrationStatus,
  type TicketPriority,
} from "@/lib/site-data-schema";
import {
  CHECKLIST_ITEMS,
  PRIORITY_META,
  STATUS_META,
  countChecklistDone,
  exportTicketsToCsv,
  formatShortDate,
  getFollowUpState,
} from "@/components/admin/ticket-utils";
import {
  TicketDetailPanel,
  type TicketPatchPayload,
} from "@/components/admin/TicketDetailPanel";
import { TicketKanbanBoard } from "@/components/admin/TicketKanbanBoard";

export type RegistrationFilter = "alle" | RegistrationStatus;
type ViewMode = "inbox" | "kanban";
type SortMode = "newest" | "priority" | "followup";

interface RegistrationsTabProps {
  registrations: RegistrationRecord[];
  supabaseConfigured: boolean;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onUpdated: (updated: RegistrationRecord) => void;
  onDeleted: (id: string) => void;
  onNotify: (type: "success" | "error", message: string) => void;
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
  const [viewMode, setViewMode] = useState<ViewMode>("inbox");
  const [statusFilter, setStatusFilter] = useState<RegistrationFilter>("alle");
  const [priorityFilter, setPriorityFilter] = useState<"alle" | TicketPriority>(
    "alle",
  );
  const [dueOnly, setDueOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const stats = useMemo(() => {
    const open = registrations.filter(
      (r) => r.status !== "angemeldet" && r.status !== "archiviert",
    ).length;
    const neu = registrations.filter((r) => r.status === "neu").length;
    const unterlagen = registrations.filter(
      (r) => r.status === "unterlagen",
    ).length;
    const due = registrations.filter((r) => {
      const state = getFollowUpState(r.follow_up_date, r.status);
      return state === "overdue" || state === "today";
    }).length;
    return { open, neu, unterlagen, due };
  }, [registrations]);

  const statusCounts = useMemo(() => {
    const map: Record<RegistrationFilter, number> = {
      alle: registrations.length,
      neu: 0,
      kontaktiert: 0,
      unterlagen: 0,
      angemeldet: 0,
      archiviert: 0,
    };
    for (const r of registrations) {
      map[r.status] += 1;
    }
    return map;
  }, [registrations]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = registrations.filter((item) => {
      if (statusFilter !== "alle" && item.status !== statusFilter) return false;
      if (priorityFilter !== "alle" && item.priority !== priorityFilter) {
        return false;
      }
      if (dueOnly) {
        const state = getFollowUpState(item.follow_up_date, item.status);
        if (state !== "overdue" && state !== "today") return false;
      }
      if (q) {
        const haystack = [
          item.booking_ref,
          item.first_name,
          item.last_name,
          item.email,
          item.phone,
          item.license_class_label,
          item.holiday_course,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "priority") {
        const diff =
          PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight;
        if (diff !== 0) return diff;
      }
      if (sortBy === "followup") {
        const aDate = a.follow_up_date ?? "9999-12-31";
        const bDate = b.follow_up_date ?? "9999-12-31";
        if (aDate !== bDate) return aDate.localeCompare(bDate);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }, [
    registrations,
    statusFilter,
    priorityFilter,
    dueOnly,
    searchQuery,
    sortBy,
  ]);

  const activeTicket =
    filteredTickets.find((t) => t.id === selectedId) ??
    filteredTickets[0] ??
    null;

  async function handlePatch(
    payload: TicketPatchPayload,
    successMsg?: string,
  ): Promise<boolean> {
    setIsMutating(true);
    try {
      const response = await fetch("/api/admin/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        registration?: RegistrationRecord;
      };
      if (!response.ok || !data.registration) {
        onNotify("error", data.error ?? "Ticket konnte nicht aktualisiert werden.");
        return false;
      }
      onUpdated(data.registration);
      if (successMsg) {
        onNotify("success", successMsg);
      }
      return true;
    } catch {
      onNotify("error", "Netzwerkfehler beim Speichern des Tickets.");
      return false;
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    setIsMutating(true);
    try {
      const response = await fetch(
        `/api/admin/registrations?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        onNotify("error", data.error ?? "Ticket konnte nicht gelöscht werden.");
        return;
      }
      onDeleted(id);
      if (selectedId === id) {
        setSelectedId(null);
      }
      onNotify("success", "Ticket wurde dauerhaft gelöscht.");
    } catch {
      onNotify("error", "Netzwerkfehler beim Löschen des Tickets.");
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Header + View Toggle + Export + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Anmeldungen &amp; Ticketsystem
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Tickets priorisieren, Unterlagen abhaken, Wiedervorlagen planen und
            direkt per WhatsApp oder E-Mail antworten.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Split-View / Kanban Toggle */}
          <div className="inline-flex rounded-full border border-[#111111]/12 bg-[#FFFFFF] p-1">
            <button
              type="button"
              onClick={() => setViewMode("inbox")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "inbox"
                  ? "bg-[#111111] text-[#ECF0F1]"
                  : "text-[#111111] hover:bg-[#ECF0F1]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
              Inbox
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "kanban"
                  ? "bg-[#111111] text-[#ECF0F1]"
                  : "text-[#111111] hover:bg-[#ECF0F1]"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              Kanban
            </button>
          </div>

          <button
            type="button"
            disabled={filteredTickets.length === 0}
            onClick={() => {
              exportTicketsToCsv(filteredTickets);
              onNotify(
                "success",
                `${filteredTickets.length} Ticket(s) als CSV exportiert.`,
              );
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-[#ECF0F1] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV-Export
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onRefresh()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#FE7D21] hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Aktualisieren
          </button>
        </div>
      </div>

      {/* Supabase Preview Notice */}
      {!supabaseConfigured && (
        <div className="rounded-[24px] border border-[#FE7D21]/35 bg-[#FFFFFF] p-5">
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
                gesetzt sind, erscheinen hier alle eingehenden Tickets live.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#111111]/10 bg-[#FFFFFF] px-4 py-3.5">
          <p className="text-[11px] font-bold tracking-wider text-[#757575] uppercase">
            Offene Tickets
          </p>
          <p className="mt-1 font-display text-3xl text-[#111111] tabular-nums">
            {stats.open}
          </p>
        </div>
        <div className="rounded-2xl border border-[#FE7D21]/30 bg-[#FFFFFF] px-4 py-3.5">
          <p className="text-[11px] font-bold tracking-wider text-[#C85606] uppercase">
            Neu (Unbearbeitet)
          </p>
          <p className="mt-1 font-display text-3xl text-[#FE7D21] tabular-nums">
            {stats.neu}
          </p>
        </div>
        <div className="rounded-2xl border border-[#111111]/10 bg-[#FFFFFF] px-4 py-3.5">
          <p className="text-[11px] font-bold tracking-wider text-[#757575] uppercase">
            Unterlagen offen
          </p>
          <p className="mt-1 font-display text-3xl text-[#111111] tabular-nums">
            {stats.unterlagen}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDueOnly((prev) => !prev)}
          className={`cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition-colors ${
            dueOnly
              ? "border-[#FE7D21] bg-[#FE7D21] text-[#FFFFFF]"
              : "border-[#111111]/10 bg-[#FFFFFF] text-[#111111] hover:border-[#FE7D21]"
          }`}
        >
          <p
            className={`text-[11px] font-bold tracking-wider uppercase ${
              dueOnly ? "text-[#FFFFFF]/90" : "text-[#757575]"
            }`}
          >
            Wiedervorlage fällig
          </p>
          <p className="mt-1 font-display text-3xl tabular-nums">{stats.due}</p>
        </button>
      </div>

      {/* Search, Status Pills, Priority & Sort */}
      <div className="space-y-3 rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#757575]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Suchen nach Name, Referenz (ROHDE-...), Telefon, Klasse oder Ferienkurs..."
              className="h-10 w-full rounded-xl border border-[#111111]/12 bg-[#ECF0F1]/55 pr-4 pl-10 text-sm text-[#111111] placeholder:text-[#757575]/80 focus:border-[#FE7D21] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Nach Priorität filtern"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as "alle" | TicketPriority)
              }
              className="h-10 rounded-xl border border-[#111111]/12 bg-[#ECF0F1]/55 px-3 text-xs font-semibold text-[#111111] focus:border-[#FE7D21] focus:outline-none"
            >
              <option value="alle">Alle Prioritäten</option>
              <option value="dringend">Nur Dringend</option>
              <option value="hoch">Nur Hoch</option>
              <option value="normal">Nur Normal</option>
            </select>

            <select
              aria-label="Sortierung"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="h-10 rounded-xl border border-[#111111]/12 bg-[#ECF0F1]/55 px-3 text-xs font-semibold text-[#111111] focus:border-[#FE7D21] focus:outline-none"
            >
              <option value="newest">Sortierung: Neueste</option>
              <option value="priority">Sortierung: Priorität</option>
              <option value="followup">Sortierung: Wiedervorlage</option>
            </select>
          </div>
        </div>

        {/* Status Filter Pills (hidden in Kanban since Kanban shows all columns) */}
        {viewMode === "inbox" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(["alle", ...REGISTRATION_STATUSES] as const).map((statusKey) => {
              const active = statusFilter === statusKey;
              const label =
                statusKey === "alle" ? "Alle" : STATUS_META[statusKey].label;
              const count = statusCounts[statusKey];
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#111111] text-[#ECF0F1]"
                      : "bg-[#ECF0F1]/75 text-[#111111] hover:bg-[#E2E7E9]"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active
                        ? statusKey === "neu" && count > 0
                          ? "bg-[#FE7D21] text-[#FFFFFF]"
                          : "bg-[#FFFFFF]/15 text-[#ECF0F1]"
                        : statusKey === "neu" && count > 0
                          ? "bg-[#FE7D21] text-[#FFFFFF]"
                          : "bg-[#FFFFFF] text-[#757575]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Area: Split-View Inbox OR Kanban Board */}
      {isLoading && registrations.length === 0 ? (
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-12 text-center text-sm text-[#757575]">
          Tickets werden geladen...
        </div>
      ) : viewMode === "kanban" ? (
        <TicketKanbanBoard
          tickets={filteredTickets}
          isBusy={isMutating}
          onSelectTicket={(id) => {
            setSelectedId(id);
            setStatusFilter("alle");
            setViewMode("inbox");
          }}
          onMoveStatus={async (id, nextStatus) => {
            await handlePatch(
              { id, status: nextStatus },
              `Ticket nach „${STATUS_META[nextStatus].label}“ verschoben.`,
            );
          }}
        />
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECF0F1] text-[#757575]">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-xl tracking-wide text-[#111111] uppercase">
            Keine Tickets in dieser Ansicht
          </h3>
          <p className="mt-1 text-sm text-[#757575]">
            Passe die Filter oder die Suche an — oder warte auf neue
            Online-Voranmeldungen.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[360px_1fr] xl:grid-cols-[390px_1fr]">
          {/* Left Ticket List */}
          <div className="max-h-[780px] space-y-2.5 overflow-y-auto pr-1">
            {filteredTickets.map((item) => {
              const isSelected = activeTicket?.id === item.id;
              const doneCount = countChecklistDone(item.checklist);
              const followUpState = getFollowUpState(
                item.follow_up_date,
                item.status,
              );

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`block w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-[#FE7D21] bg-[#FFFFFF] ring-2 ring-[#FE7D21]/20"
                      : "border-[#111111]/10 bg-[#FFFFFF] hover:border-[#111111]/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wider text-[#757575] tabular-nums">
                      {item.booking_ref}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_META[item.status].badgeClass}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${STATUS_META[item.status].dotClass}`}
                      />
                      {STATUS_META[item.status].shortLabel}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm font-extrabold text-[#111111]">
                    {item.first_name} {item.last_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#757575]">
                    {item.license_class_label} · {item.holiday_course}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    {item.priority !== "normal" && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${PRIORITY_META[item.priority].badgeClass}`}
                      >
                        <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                        {PRIORITY_META[item.priority].label}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF0F1] px-2 py-0.5 font-semibold text-[#111111] tabular-nums">
                      <FileCheck2
                        className="h-3 w-3 text-[#FE7D21]"
                        aria-hidden="true"
                      />
                      {doneCount}/{CHECKLIST_ITEMS.length}
                    </span>

                    {item.follow_up_date && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                          followUpState === "overdue"
                            ? "bg-red-600 text-[#FFFFFF]"
                            : followUpState === "today"
                              ? "bg-[#FE7D21] text-[#FFFFFF]"
                              : "bg-[#ECF0F1] text-[#555555]"
                        }`}
                      >
                        <CalendarClock className="h-3 w-3" aria-hidden="true" />
                        {formatShortDate(item.follow_up_date)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Sticky Ticket Detail Workspace */}
          <div className="lg:sticky lg:top-6">
            {activeTicket ? (
              <TicketDetailPanel
                key={activeTicket.id}
                ticket={activeTicket}
                isBusy={isMutating}
                onPatch={handlePatch}
                onDelete={handleDelete}
              />
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
