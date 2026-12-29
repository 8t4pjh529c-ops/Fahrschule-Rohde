"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Flame,
  MapPin,
  User,
} from "lucide-react";
import { type TheorySession } from "@/data/driving-school";
import { useSiteContent } from "@/components/SiteContentProvider";
import { useContactOverlay } from "@/components/OverlayProvider";
import { LiveOpenBadge } from "@/components/LiveOpenBadge";

interface NextCourseState {
  id: string;
  daysUntil: number | null;
}

function getNextUpcomingCourse(
  courses: TheorySession[],
  now: Date
): NextCourseState {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;

  for (const course of courses) {
    if (!course.startIso) continue;
    const [year, month, day] = course.startIso.split("-").map(Number);
    if (!year || !month || !day) continue;
    const startDate = new Date(year, month - 1, day);
    const diffDays = Math.round(
      (startDate.getTime() - today.getTime()) / msPerDay
    );
    if (diffDays >= 0) {
      return { id: course.id, daysUntil: diffDays };
    }
  }

  return { id: courses[0]?.id ?? "", daysUntil: null };
}

function formatCountdownBadge(daysUntil: number | null): string {
  if (daysUntil === null) return "Nächster Kurs";
  if (daysUntil === 0) return "Nächster Kurs · ab heute";
  if (daysUntil === 1) return "Nächster Kurs · in 1 Tag";
  return `Nächster Kurs · in ${daysUntil} Tagen`;
}

export function TheoryScheduleSection() {
  const { theorySchedule, branch, schoolInfo } = useSiteContent();
  const { openOverlay } = useContactOverlay();

  const [nextCourse, setNextCourse] = useState<NextCourseState>({
    id: theorySchedule[0]?.id ?? "",
    daysUntil: null,
  });

  useEffect(() => {
    setNextCourse(getNextUpcomingCourse(theorySchedule, new Date()));
  }, [theorySchedule]);

  return (
    <section
      id="theorieplan"
      aria-label="Theorie-Ferienkurse in den Schulferien in Sachsen"
      className="section-lazy bg-[#ECF0F1] py-14 text-[#111111] sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Two26 Editorial Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FE7D21]">
                FERIENKURSE · SACHSEN 2027
              </p>
              <LiveOpenBadge />
            </div>
            <h2 className="mt-3 font-display text-[clamp(2.75rem,8.5vw,6rem)] uppercase leading-[0.94] tracking-tight text-[#111111]">
              <span className="block">THEORIE IN 1 WOCHE.</span>
              <span className="block text-[#FE7D21]">IN DEN FERIEN.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#757575] sm:text-base">
              In der{" "}
              <strong className="text-[#111111]">
                {branch.street}, {branch.postalCode} {branch.city}
              </strong>
              : Bei {schoolInfo.name} findet die Theorie{" "}
              <strong className="text-[#111111]">
                immer als kompakter 1-Wochen-Kurs in den Schulferien in Sachsen
              </strong>{" "}
              statt — alle Pflicht-Lektionen kompakt am Stück statt monatelangem
              Warten.
            </p>
          </div>

          <a
            href={branch.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2.5 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#FE7D21] hover:text-[#111111]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#FE7D21]" aria-hidden="true" />
            <span>Route zur Fahrschule ↗</span>
          </a>
        </div>

        {/* Crisp #FFFFFF Sachsen Ferienkurs Cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {theorySchedule.map((course) => {
            const isNext = course.id === nextCourse.id;

            return (
              <article
                key={course.id}
                className={`flex min-w-0 flex-col justify-between rounded-[20px] bg-[#FFFFFF] p-5 sm:p-6 ${
                  isNext
                    ? "border-2 border-[#FE7D21] shadow-[0_12px_32px_rgba(254,125,33,0.12)]"
                    : "shadow-[0_8px_28px_rgba(17,17,17,0.04)] ring-1 ring-[#111111]/8"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111111] font-display text-sm uppercase tracking-wider text-[#FE7D21]">
                        {course.dayShort}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-xl uppercase leading-none text-[#111111]">
                          {course.day}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#757575]">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#FE7D21]"
                            aria-hidden="true"
                          />
                          {course.dateRange ? (
                            <span className="font-bold text-[#111111] tabular-nums">
                              {course.dateRange}
                            </span>
                          ) : (
                            <span>1-Wochen-Kompaktkurs · Schulferien Sachsen</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isNext ? (
                        <span className="inline-flex items-center rounded-full bg-[#FE7D21] px-3 py-1 text-xs font-bold text-[#111111] tabular-nums shadow-xs">
                          {formatCountdownBadge(nextCourse.daysUntil)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-[#FE7D21]/15 px-3 py-1 text-xs font-bold text-[#111111] ring-1 ring-[#FE7D21]/40">
                          1 Woche
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-4 font-sans text-base font-bold leading-snug text-[#111111] sm:text-lg">
                    {course.topic}
                  </h3>

                  {/* Live Seat Availability Meter */}
                  {course.totalSeats > 0 && (() => {
                    const free = Math.max(0, Math.min(course.availableSeats, course.totalSeats));
                    const occupiedPct = Math.round(((course.totalSeats - free) / course.totalSeats) * 100);
                    const isSoldOut = free === 0;
                    const isLow = free > 0 && free <= 3;

                    return (
                      <div className="mt-4 rounded-xl bg-[#ECF0F1]/70 px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="inline-flex items-center gap-1.5 text-[#111111]">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isSoldOut
                                  ? "bg-[#757575]"
                                  : isLow
                                    ? "animate-pulse bg-[#FE7D21]"
                                    : "bg-emerald-500"
                              }`}
                            />
                            {isSoldOut
                              ? "Kurs aktuell ausgebucht"
                              : isLow
                                ? `Nur noch ${free} ${free === 1 ? "Platz" : "Plätze"} frei!`
                                : `${free} von ${course.totalSeats} Plätzen frei`}
                          </span>
                          <span className="text-[#757575] tabular-nums">
                            {occupiedPct} % belegt
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#111111]/10">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isSoldOut
                                ? "bg-[#757575]"
                                : isLow
                                  ? "bg-[#FE7D21]"
                                  : "bg-[#111111]"
                            }`}
                            style={{ width: `${occupiedPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-4 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[#757575]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#111111]">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[#FE7D21]"
                        aria-hidden="true"
                      />
                      {branch.shortName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <User
                        className="h-3.5 w-3.5 shrink-0 text-[#757575]"
                        aria-hidden="true"
                      />
                      {course.instructorName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openOverlay(undefined, course.id)}
                    className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#FE7D21] transition-colors hover:text-[#111111]"
                  >
                    <span>
                      {course.availableSeats === 0
                        ? "Warteliste anfragen"
                        : "Platz anfragen"}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Compact #111111 Ferienkurs-Anmeldung & Beratung Callout */}
        <div className="mt-8 rounded-[24px] bg-[#111111] p-6 text-[#ECF0F1] shadow-xl sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FE7D21]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FE7D21]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Begrenzte Plätze pro Ferienwoche
            </span>
            <h3 className="mt-3 font-display text-2xl uppercase tracking-wide text-[#ECF0F1] sm:text-3xl">
              Nächsten Ferienkurs in Sachsen sichern?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#ECF0F1]/75 sm:text-base">
              Die genauen Kurstage in den nächsten sächsischen Schulferien
              erfährst du direkt bei {schoolInfo.owner} unter{" "}
              <a
                href={schoolInfo.phoneHref}
                className="font-bold text-[#ECF0F1] underline decoration-[#FE7D21] underline-offset-2 tabular-nums hover:text-[#FE7D21]"
              >
                {schoolInfo.phone}
              </a>{" "}
              oder per unverbindlicher Online-Anfrage.
            </p>
          </div>

          <div className="mt-6 shrink-0 lg:mt-0">
            <button
              type="button"
              onClick={() => openOverlay()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FE7D21] px-6 py-4 text-sm font-bold uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#E56910] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FE7D21] sm:w-auto"
            >
              <span>Ferienkurs anfragen</span>
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
