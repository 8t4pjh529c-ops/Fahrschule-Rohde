"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  FileCheck2,
  Flag,
} from "lucide-react";
import type {
  RegistrationRecord,
  RegistrationStatus,
} from "@/lib/site-data-schema";
import {
  CHECKLIST_ITEMS,
  PRIORITY_META,
  STATUS_META,
  countChecklistDone,
  formatShortDate,
  getFollowUpState,
} from "@/components/admin/ticket-utils";

const KANBAN_COLUMNS: RegistrationStatus[] = [
  "neu",
  "kontaktiert",
  "unterlagen",
  "angemeldet",
];

interface TicketKanbanBoardProps {
  tickets: RegistrationRecord[];
  isBusy: boolean;
  onSelectTicket: (id: string) => void;
  onMoveStatus: (id: string, nextStatus: RegistrationStatus) => Promise<void>;
}

export function TicketKanbanBoard({
  tickets,
  isBusy,
  onSelectTicket,
  onMoveStatus,
}: TicketKanbanBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<RegistrationStatus | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const archivedTickets = tickets.filter((t) => t.status === "archiviert");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_COLUMNS.map((colStatus, colIndex) => {
          const columnTickets = tickets.filter((t) => t.status === colStatus);
          const isOver = dropTarget === colStatus;
          const prevStatus = colIndex > 0 ? KANBAN_COLUMNS[colIndex - 1] : null;
          const nextStatus =
            colIndex < KANBAN_COLUMNS.length - 1
              ? KANBAN_COLUMNS[colIndex + 1]
              : "archiviert";

          return (
            <div
              key={colStatus}
              onDragOver={(e) => {
                e.preventDefault();
                setDropTarget(colStatus);
              }}
              onDragLeave={() => setDropTarget(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDropTarget(null);
                const id = e.dataTransfer.getData("text/plain") || draggedId;
                setDraggedId(null);
                if (id) {
                  const found = tickets.find((t) => t.id === id);
                  if (found && found.status !== colStatus) {
                    void onMoveStatus(id, colStatus);
                  }
                }
              }}
              className={`flex min-h-[380px] flex-col rounded-[24px] border p-3.5 transition-colors ${
                isOver
                  ? "border-[#FE7D21] bg-[#FE7D21]/8"
                  : "border-[#111111]/10 bg-[#FFFFFF]/80"
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${STATUS_META[colStatus].dotClass}`}
                  />
                  <h3 className="text-xs font-extrabold tracking-wider text-[#111111] uppercase">
                    {STATUS_META[colStatus].label}
                  </h3>
                </div>
                <span className="rounded-full bg-[#ECF0F1] px-2.5 py-0.5 text-xs font-bold text-[#111111] tabular-nums">
                  {columnTickets.length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex-1 space-y-2.5">
                {columnTickets.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#111111]/12 px-3 py-8 text-center text-xs text-[#757575]">
                    Keine Tickets
                  </div>
                ) : (
                  columnTickets.map((item) => {
                    const doneCount = countChecklistDone(item.checklist);
                    const followUpState = getFollowUpState(
                      item.follow_up_date,
                      item.status,
                    );

                    return (
                      <article
                        key={item.id}
                        draggable={!isBusy}
                        onDragStart={(e) => {
                          setDraggedId(item.id);
                          e.dataTransfer.setData("text/plain", item.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDropTarget(null);
                        }}
                        className="group rounded-2xl border border-[#111111]/10 bg-[#FFFFFF] p-3.5 shadow-xs transition-all hover:border-[#FE7D21] hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTicket(item.id)}
                          className="block w-full cursor-pointer text-left"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold tracking-wider text-[#757575] tabular-nums">
                              {item.booking_ref}
                            </span>
                            {item.priority !== "normal" && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${PRIORITY_META[item.priority].badgeClass}`}
                              >
                                <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                                {PRIORITY_META[item.priority].label}
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 text-sm font-extrabold text-[#111111] group-hover:text-[#FE7D21]">
                            {item.first_name} {item.last_name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#757575]">
                            {item.license_class_label}
                          </p>
                          <p className="truncate text-[11px] font-medium text-[#111111]/80">
                            {item.holiday_course}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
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
                                <CalendarClock
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {formatShortDate(item.follow_up_date)}
                              </span>
                            )}
                          </div>
                        </button>

                        {/* Quick move buttons (also great for mobile/touch) */}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#111111]/8 pt-2">
                          {prevStatus ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void onMoveStatus(item.id, prevStatus)}
                              title={`Zurück zu ${STATUS_META[prevStatus].label}`}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ECF0F1] px-2.5 py-1 text-[10px] font-bold text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] disabled:opacity-40"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                              {STATUS_META[prevStatus].shortLabel}
                            </button>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onMoveStatus(item.id, nextStatus)}
                            title={`Weiter zu ${STATUS_META[nextStatus].label}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ECF0F1] px-2.5 py-1 text-[10px] font-bold text-[#111111] hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:opacity-40"
                          >
                            {STATUS_META[nextStatus].shortLabel}
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsible Archived Row */}
      {archivedTickets.length > 0 && (
        <div className="rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-4">
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between text-xs font-bold tracking-wider text-[#757575] uppercase"
          >
            <span>Archivierte Tickets ({archivedTickets.length})</span>
            <span>{showArchived ? "Ausblenden" : "Anzeigen"}</span>
          </button>

          {showArchived && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {archivedTickets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTicket(item.id)}
                  className="cursor-pointer rounded-xl border border-[#111111]/10 bg-[#ECF0F1]/60 p-3 text-left transition-colors hover:border-[#FE7D21]"
                >
                  <p className="text-[11px] font-bold text-[#757575] tabular-nums">
                    {item.booking_ref}
                  </p>
                  <p className="text-sm font-bold text-[#111111]">
                    {item.first_name} {item.last_name}
                  </p>
                  <p className="truncate text-xs text-[#757575]">
                    {item.license_class_label}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
