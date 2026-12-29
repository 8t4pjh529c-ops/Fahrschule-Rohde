"use client";

import { useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import type {
  FaqItem,
  Instructor,
  LicenseCategoryId,
  LicenseClass,
  OpeningHour,
  Testimonial,
  TheorySession,
} from "@/data/driving-school";
import type { SiteContent } from "@/lib/site-data-schema";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#111111]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#757575]/65 focus:border-[#FE7D21] focus:outline-none";

const LABEL_CLASS =
  "mb-1.5 block text-[11px] font-semibold tracking-wider text-[#757575] uppercase";

const CARD_CLASS =
  "rounded-[24px] border border-[#111111]/10 bg-[#FFFFFF] p-5 sm:p-6";

const LICENSE_CATEGORIES: Array<{ value: LicenseCategoryId; label: string }> = [
  { value: "pkw", label: "PKW" },
  { value: "motorrad", label: "Motorrad / Roller" },
  { value: "anhaenger", label: "Anhänger" },
  { value: "seminare", label: "Seminare / Sonderkurse" },
];

const FAQ_CATEGORIES: Array<{ value: FaqItem["category"]; label: string }> = [
  { value: "b197", label: "B197 / Automatik" },
  { value: "kosten", label: "Kosten & Preise" },
  { value: "ablauf", label: "Ablauf & Theorie" },
  { value: "pruefung", label: "Prüfung" },
  { value: "seminare", label: "Seminare" },
  { value: "b196", label: "B196" },
];

function parseNumberInput(raw: string, fallback = 0): number {
  if (raw.trim() === "") return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function parseIntInput(raw: string, fallback = 0): number {
  if (raw.trim() === "") return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function derivePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (!digits) return "tel:";
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `tel:+49${digits.slice(1)}`;
  return `tel:${digits}`;
}

/* -------------------------------------------------------------------------- */
/* 1. STAMMDATEN                                                              */
/* -------------------------------------------------------------------------- */

interface StammdatenTabProps {
  content: SiteContent;
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function StammdatenTab({ content, onChange }: StammdatenTabProps) {
  const { schoolInfo, branch, priceDisclaimer } = content;

  function updateSchoolInfo(patch: Partial<SiteContent["schoolInfo"]>) {
    onChange((prev) => ({
      ...prev,
      schoolInfo: {
        ...prev.schoolInfo,
        ...patch,
      },
    }));
  }

  function updateBranch(patch: Partial<SiteContent["branch"]>) {
    onChange((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        ...patch,
      },
    }));
  }

  function updateOpeningHour(index: number, patch: Partial<OpeningHour>) {
    onChange((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        openingHours: prev.branch.openingHours.map((row, idx) =>
          idx === index ? { ...row, ...patch } : row,
        ),
      },
    }));
  }

  function addOpeningHour() {
    onChange((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        openingHours: [
          ...prev.branch.openingHours,
          { label: "Neue Zeit", hours: "Nach Vereinbarung" },
        ],
      },
    }));
  }

  function removeOpeningHour(index: number) {
    onChange((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        openingHours: prev.branch.openingHours.filter((_, idx) => idx !== index),
      },
    }));
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
          Stammdaten & Standort
        </h2>
        <p className="mt-1 text-sm text-[#757575]">
          Kontaktdaten, Adresse, Öffnungszeiten und Preishinweis für die gesamte
          Webseite.
        </p>
      </div>

      <div className={CARD_CLASS}>
        <h3 className="font-display text-xl tracking-wide text-[#111111] uppercase">
          Fahrschule & Kontakt
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="school-name" className={LABEL_CLASS}>
              Fahrschulname
            </label>
            <input
              id="school-name"
              type="text"
              value={schoolInfo.name}
              onChange={(e) => updateSchoolInfo({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="school-short-name" className={LABEL_CLASS}>
              Kurzname
            </label>
            <input
              id="school-short-name"
              type="text"
              value={schoolInfo.shortName}
              onChange={(e) => updateSchoolInfo({ shortName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="school-owner" className={LABEL_CLASS}>
              Inhaber
            </label>
            <input
              id="school-owner"
              type="text"
              value={schoolInfo.owner}
              onChange={(e) => updateSchoolInfo({ owner: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="school-phone" className={LABEL_CLASS}>
              Telefonnummer (Anzeige)
            </label>
            <input
              id="school-phone"
              type="text"
              value={schoolInfo.phone}
              onChange={(e) =>
                updateSchoolInfo({
                  phone: e.target.value,
                  phoneHref: derivePhoneHref(e.target.value),
                })
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="school-email" className={LABEL_CLASS}>
              E-Mail-Adresse
            </label>
            <input
              id="school-email"
              type="email"
              value={schoolInfo.email}
              onChange={(e) => updateSchoolInfo({ email: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="school-website" className={LABEL_CLASS}>
              Website-Domain
            </label>
            <input
              id="school-website"
              type="text"
              value={schoolInfo.website}
              onChange={(e) => updateSchoolInfo({ website: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <h3 className="font-display text-xl tracking-wide text-[#111111] uppercase">
          Standort & Öffnungszeiten
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="branch-street" className={LABEL_CLASS}>
              Straße & Hausnummer
            </label>
            <input
              id="branch-street"
              type="text"
              value={branch.street}
              onChange={(e) => updateBranch({ street: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="branch-zip" className={LABEL_CLASS}>
              PLZ
            </label>
            <input
              id="branch-zip"
              type="text"
              value={branch.postalCode}
              onChange={(e) => updateBranch({ postalCode: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="branch-city" className={LABEL_CLASS}>
              Stadt
            </label>
            <input
              id="branch-city"
              type="text"
              value={branch.city}
              onChange={(e) => updateBranch({ city: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="branch-maps" className={LABEL_CLASS}>
              Google Maps URL
            </label>
            <input
              id="branch-maps"
              type="url"
              value={branch.mapsUrl}
              onChange={(e) => updateBranch({ mapsUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-6 border-t border-[#111111]/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wider text-[#757575] uppercase">
              Öffnungszeiten / Bürozeiten
            </p>
            <button
              type="button"
              onClick={addOpeningHour}
              disabled={branch.openingHours.length >= 12}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-[#ECF0F1] transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Zeile hinzufügen
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {branch.openingHours.map((row, index) => (
              <div
                key={`opening-${index}`}
                className="grid gap-3 rounded-2xl bg-[#ECF0F1]/70 p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <div>
                  <label
                    htmlFor={`opening-label-${index}`}
                    className={LABEL_CLASS}
                  >
                    Bezeichnung
                  </label>
                  <input
                    id={`opening-label-${index}`}
                    type="text"
                    value={row.label}
                    onChange={(e) =>
                      updateOpeningHour(index, { label: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label
                    htmlFor={`opening-hours-${index}`}
                    className={LABEL_CLASS}
                  >
                    Zeiten
                  </label>
                  <input
                    id={`opening-hours-${index}`}
                    type="text"
                    value={row.hours}
                    onChange={(e) =>
                      updateOpeningHour(index, { hours: e.target.value })
                    }
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removeOpeningHour(index)}
                    aria-label="Öffnungszeit entfernen"
                    className="inline-flex h-[42px] items-center justify-center rounded-xl border border-red-200 bg-[#FFFFFF] px-3 text-red-700 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <label htmlFor="price-disclaimer" className={LABEL_CLASS}>
          Preishinweis / Preis-Disclaimer (unter der Preisliste)
        </label>
        <textarea
          id="price-disclaimer"
          rows={3}
          value={priceDisclaimer}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              priceDisclaimer: e.target.value,
            }))
          }
          className={INPUT_CLASS}
        />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. KLASSEN & PREISE                                                        */
/* -------------------------------------------------------------------------- */

interface LicenseClassesTabProps {
  classes: LicenseClass[];
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function LicenseClassesTab({
  classes,
  onChange,
}: LicenseClassesTabProps) {
  function updateClass(id: string, patch: Partial<LicenseClass>) {
    onChange((prev) => ({
      ...prev,
      licenseClasses: prev.licenseClasses.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function updateExamFees(
    id: string,
    patch: Partial<LicenseClass["examFees"]>,
  ) {
    onChange((prev) => ({
      ...prev,
      licenseClasses: prev.licenseClasses.map((item) =>
        item.id === id
          ? { ...item, examFees: { ...item.examFees, ...patch } }
          : item,
      ),
    }));
  }

  function addClass() {
    const newClass: LicenseClass = {
      id: `klasse-${Date.now()}`,
      code: "NEU",
      name: "Neue Führerscheinklasse",
      category: "pkw",
      minAge: 18,
      baseFee: 450,
      lessonPrice: 60,
      specialLessonPrice: 65,
      theoryUnits: 14,
      specialLessonsRequired: 12,
      examFees: {
        theory: 75,
        practical: 150,
        tuevTotal: 154,
      },
      durationHint: "6–10 Wochen",
      highlights: ["Persönliche Betreuung durch Stefan Rohde"],
      badge: "",
      description: "Kurzbeschreibung der Führerscheinklasse.",
    };
    onChange((prev) => ({
      ...prev,
      licenseClasses: [...prev.licenseClasses, newClass],
    }));
  }

  function deleteClass(id: string) {
    if (classes.length <= 1) return;
    onChange((prev) => ({
      ...prev,
      licenseClasses: prev.licenseClasses.filter((item) => item.id !== id),
    }));
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Führerscheinklassen & Preise
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Alle Grundbeträge, Fahrstundenpreise (€/45 Min.), Sonderfahrten und
            Prüfungsgebühren direkt pflegen.
          </p>
        </div>

        <button
          type="button"
          onClick={addClass}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Neue Klasse
        </button>
      </div>

      <div className="space-y-5">
        {classes.map((item, idx) => (
          <article key={item.id} className={CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-2xl bg-[#111111] px-3 font-display text-lg tracking-wider text-[#ECF0F1] uppercase">
                  {item.code || `#${idx + 1}`}
                </span>
                <div>
                  <h3 className="font-display text-xl tracking-wide text-[#111111] uppercase">
                    {item.name || "Unbenannte Klasse"}
                  </h3>
                  <p className="text-xs text-[#757575] tabular-nums">
                    Grundbetrag: {item.baseFee} € · Fahrstunde:{" "}
                    <span className="font-semibold text-[#FE7D21]">
                      {item.lessonPrice} €/45 Min.
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={classes.length <= 1}
                onClick={() => deleteClass(item.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Klasse löschen
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor={`cls-code-${item.id}`} className={LABEL_CLASS}>
                  Code (z. B. B, B197, A)
                </label>
                <input
                  id={`cls-code-${item.id}`}
                  type="text"
                  value={item.code}
                  onChange={(e) => updateClass(item.id, { code: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`cls-name-${item.id}`} className={LABEL_CLASS}>
                  Name
                </label>
                <input
                  id={`cls-name-${item.id}`}
                  type="text"
                  value={item.name}
                  onChange={(e) => updateClass(item.id, { name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`cls-cat-${item.id}`} className={LABEL_CLASS}>
                  Kategorie
                </label>
                <select
                  id={`cls-cat-${item.id}`}
                  value={item.category}
                  onChange={(e) =>
                    updateClass(item.id, {
                      category: e.target.value as LicenseCategoryId,
                    })
                  }
                  className={INPUT_CLASS}
                >
                  {LICENSE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`cls-age-${item.id}`} className={LABEL_CLASS}>
                  Mindestalter
                </label>
                <input
                  id={`cls-age-${item.id}`}
                  type="number"
                  min={14}
                  max={99}
                  value={item.minAge}
                  onChange={(e) =>
                    updateClass(item.id, {
                      minAge: parseIntInput(e.target.value, item.minAge),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor={`cls-base-${item.id}`} className={LABEL_CLASS}>
                  Grundbetrag (€)
                </label>
                <input
                  id={`cls-base-${item.id}`}
                  type="number"
                  min={0}
                  step="1"
                  value={item.baseFee}
                  onChange={(e) =>
                    updateClass(item.id, {
                      baseFee: parseNumberInput(e.target.value, item.baseFee),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor={`cls-lesson-${item.id}`}
                  className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#FE7D21] uppercase"
                >
                  Übungsstunde (€/45 Min.)
                </label>
                <input
                  id={`cls-lesson-${item.id}`}
                  type="number"
                  min={0}
                  step="0.5"
                  value={item.lessonPrice}
                  onChange={(e) =>
                    updateClass(item.id, {
                      lessonPrice: parseNumberInput(
                        e.target.value,
                        item.lessonPrice,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} border-[#FE7D21]/45 bg-[#FE7D21]/5 font-semibold tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor={`cls-special-${item.id}`} className={LABEL_CLASS}>
                  Sonderfahrt (€/45 Min.)
                </label>
                <input
                  id={`cls-special-${item.id}`}
                  type="number"
                  min={0}
                  step="0.5"
                  value={item.specialLessonPrice}
                  onChange={(e) =>
                    updateClass(item.id, {
                      specialLessonPrice: parseNumberInput(
                        e.target.value,
                        item.specialLessonPrice,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor={`cls-theory-${item.id}`} className={LABEL_CLASS}>
                  Theorie-Einheiten
                </label>
                <input
                  id={`cls-theory-${item.id}`}
                  type="number"
                  min={0}
                  value={item.theoryUnits}
                  onChange={(e) =>
                    updateClass(item.id, {
                      theoryUnits: parseIntInput(
                        e.target.value,
                        item.theoryUnits,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor={`cls-special-req-${item.id}`}
                  className={LABEL_CLASS}
                >
                  Pflicht-Sonderfahrten
                </label>
                <input
                  id={`cls-special-req-${item.id}`}
                  type="number"
                  min={0}
                  value={item.specialLessonsRequired}
                  onChange={(e) =>
                    updateClass(item.id, {
                      specialLessonsRequired: parseIntInput(
                        e.target.value,
                        item.specialLessonsRequired,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor={`cls-dur-${item.id}`} className={LABEL_CLASS}>
                  Dauer-Hinweis
                </label>
                <input
                  id={`cls-dur-${item.id}`}
                  type="text"
                  value={item.durationHint}
                  onChange={(e) =>
                    updateClass(item.id, { durationHint: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`cls-badge-${item.id}`} className={LABEL_CLASS}>
                  Badge (optional)
                </label>
                <input
                  id={`cls-badge-${item.id}`}
                  type="text"
                  value={item.badge ?? ""}
                  placeholder="z. B. Beliebt"
                  onChange={(e) =>
                    updateClass(item.id, { badge: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 rounded-2xl bg-[#ECF0F1]/70 p-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`cls-exam-theory-${item.id}`}
                  className={LABEL_CLASS}
                >
                  Prüfung Theorie (€)
                </label>
                <input
                  id={`cls-exam-theory-${item.id}`}
                  type="number"
                  min={0}
                  step="0.5"
                  value={item.examFees.theory}
                  onChange={(e) =>
                    updateExamFees(item.id, {
                      theory: parseNumberInput(
                        e.target.value,
                        item.examFees.theory,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor={`cls-exam-prac-${item.id}`}
                  className={LABEL_CLASS}
                >
                  Prüfung Praxis (€)
                </label>
                <input
                  id={`cls-exam-prac-${item.id}`}
                  type="number"
                  min={0}
                  step="0.5"
                  value={item.examFees.practical}
                  onChange={(e) =>
                    updateExamFees(item.id, {
                      practical: parseNumberInput(
                        e.target.value,
                        item.examFees.practical,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor={`cls-exam-tuev-${item.id}`}
                  className={LABEL_CLASS}
                >
                  DEKRA / TÜV gesamt (€)
                </label>
                <input
                  id={`cls-exam-tuev-${item.id}`}
                  type="number"
                  min={0}
                  step="0.5"
                  value={item.examFees.tuevTotal}
                  onChange={(e) =>
                    updateExamFees(item.id, {
                      tuevTotal: parseNumberInput(
                        e.target.value,
                        item.examFees.tuevTotal,
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor={`cls-desc-${item.id}`} className={LABEL_CLASS}>
                  Beschreibung
                </label>
                <textarea
                  id={`cls-desc-${item.id}`}
                  rows={4}
                  value={item.description}
                  onChange={(e) =>
                    updateClass(item.id, { description: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor={`cls-highlights-${item.id}`}
                  className={LABEL_CLASS}
                >
                  Highlights (ein Punkt pro Zeile)
                </label>
                <textarea
                  id={`cls-highlights-${item.id}`}
                  rows={4}
                  value={item.highlights.join("\n")}
                  onChange={(e) =>
                    updateClass(item.id, {
                      highlights: e.target.value.split("\n"),
                    })
                  }
                  placeholder="Ein Vorteil pro Zeile..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. FERIENKURSE / THEORIEPLAN                                               */
/* -------------------------------------------------------------------------- */

interface HolidayCoursesTabProps {
  sessions: TheorySession[];
  defaultInstructorName: string;
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function HolidayCoursesTab({
  sessions,
  defaultInstructorName,
  onChange,
}: HolidayCoursesTabProps) {
  function updateSession(id: string, patch: Partial<TheorySession>) {
    onChange((prev) => ({
      ...prev,
      theorySchedule: prev.theorySchedule.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function addSession() {
    const newSession: TheorySession = {
      id: `ferienkurs-${Date.now()}`,
      branchId: "engelsdorf",
      day: "Neuer Ferienkurs",
      dayShort: "FK",
      dateRange: "TT.MM. – TT.MM.JJJJ",
      startIso: "",
      startTime: "09:00",
      endTime: "12:15",
      lessonNumber: "7 Tage Intensiv · Grundstoff",
      topic: "Kompletter Grundstoff in den Ferien",
      instructorName: defaultInstructorName || "Stefan Rohde",
      totalSeats: 16,
      availableSeats: 10,
    };
    onChange((prev) => ({
      ...prev,
      theorySchedule: [...prev.theorySchedule, newSession],
    }));
  }

  function deleteSession(id: string) {
    onChange((prev) => ({
      ...prev,
      theorySchedule: prev.theorySchedule.filter((item) => item.id !== id),
    }));
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Ferienkurse & Theorie-Termine
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Ferienkurse erscheinen sowohl im Theorieplan als auch als Auswahl im
            Anmeldeformular.
          </p>
        </div>

        <button
          type="button"
          onClick={addSession}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ferienkurs hinzufügen
        </button>
      </div>

      <div className="space-y-4">
        {sessions.map((session) => (
          <article key={session.id} className={CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-2xl bg-[#FE7D21] px-3 font-display text-base tracking-wider text-[#FFFFFF] uppercase">
                  {session.dayShort || "FK"}
                </span>
                <div>
                  <h3 className="font-display text-xl tracking-wide text-[#111111] uppercase">
                    {session.day || "Unbenannter Kurs"}
                  </h3>
                  {session.dateRange && (
                    <p className="text-xs text-[#757575] tabular-nums">
                      {session.dateRange}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => deleteSession(session.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Entfernen
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor={`ts-day-${session.id}`} className={LABEL_CLASS}>
                  Titel / Kursname (day)
                </label>
                <input
                  id={`ts-day-${session.id}`}
                  type="text"
                  value={session.day}
                  onChange={(e) =>
                    updateSession(session.id, { day: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor={`ts-short-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Kürzel (dayShort)
                </label>
                <input
                  id={`ts-short-${session.id}`}
                  type="text"
                  value={session.dayShort}
                  onChange={(e) =>
                    updateSession(session.id, { dayShort: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor={`ts-iso-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Startdatum ISO (YYYY-MM-DD)
                </label>
                <input
                  id={`ts-iso-${session.id}`}
                  type="text"
                  placeholder="2026-07-06"
                  value={session.startIso ?? ""}
                  onChange={(e) =>
                    updateSession(session.id, { startIso: e.target.value })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor={`ts-range-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Datumszeitraum (dateRange)
                </label>
                <input
                  id={`ts-range-${session.id}`}
                  type="text"
                  placeholder="z. B. 06.07. – 14.07.2026"
                  value={session.dateRange ?? ""}
                  onChange={(e) =>
                    updateSession(session.id, { dateRange: e.target.value })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor={`ts-lesson-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Umfang / Lektion (lessonNumber)
                </label>
                <input
                  id={`ts-lesson-${session.id}`}
                  type="text"
                  value={session.lessonNumber}
                  onChange={(e) =>
                    updateSession(session.id, { lessonNumber: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor={`ts-inst-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Fahrlehrer
                </label>
                <input
                  id={`ts-inst-${session.id}`}
                  type="text"
                  value={session.instructorName}
                  onChange={(e) =>
                    updateSession(session.id, {
                      instructorName: e.target.value,
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label
                  htmlFor={`ts-topic-${session.id}`}
                  className={LABEL_CLASS}
                >
                  Thema / Beschreibung (topic)
                </label>
                <input
                  id={`ts-topic-${session.id}`}
                  type="text"
                  value={session.topic}
                  onChange={(e) =>
                    updateSession(session.id, { topic: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </article>
        ))}

        {sessions.length === 0 && (
          <div className={`${CARD_CLASS} text-center text-sm text-[#757575]`}>
            Noch keine Ferienkurse angelegt. Klicke auf „Ferienkurs hinzufügen“.
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. FAHRLEHRER                                                              */
/* -------------------------------------------------------------------------- */

interface InstructorTabProps {
  instructor: Instructor;
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function InstructorTab({ instructor, onChange }: InstructorTabProps) {
  const [specialtiesDraft, setSpecialtiesDraft] = useState<string>(
    instructor.specialties.join(", "),
  );

  function updateInstructor(patch: Partial<Instructor>) {
    onChange((prev) => ({
      ...prev,
      instructor: {
        ...prev.instructor,
        ...patch,
      },
    }));
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
          Fahrlehrer-Profil
        </h2>
        <p className="mt-1 text-sm text-[#757575]">
          Persönliche Vorstellung, Rolle, Zitat und Schwerpunkte auf der
          Startseite.
        </p>
      </div>

      <div className={CARD_CLASS}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="inst-name" className={LABEL_CLASS}>
              Name
            </label>
            <input
              id="inst-name"
              type="text"
              value={instructor.name}
              onChange={(e) => updateInstructor({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="inst-role" className={LABEL_CLASS}>
              Rolle / Titel
            </label>
            <input
              id="inst-role"
              type="text"
              value={instructor.role}
              onChange={(e) => updateInstructor({ role: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-initials" className={LABEL_CLASS}>
                Initialen
              </label>
              <input
                id="inst-initials"
                type="text"
                maxLength={6}
                value={instructor.initials}
                onChange={(e) => updateInstructor({ initials: e.target.value })}
                className={`${INPUT_CLASS} uppercase`}
              />
            </div>
            <div>
              <label htmlFor="inst-exp" className={LABEL_CLASS}>
                Jahre Erfahrung
              </label>
              <input
                id="inst-exp"
                type="number"
                min={0}
                max={80}
                value={instructor.experienceYears}
                onChange={(e) =>
                  updateInstructor({
                    experienceYears: parseIntInput(
                      e.target.value,
                      instructor.experienceYears,
                    ),
                  })
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="inst-specialties" className={LABEL_CLASS}>
              Schwerpunkte (kommagetrennt)
            </label>
            <input
              id="inst-specialties"
              type="text"
              value={specialtiesDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setSpecialtiesDraft(raw);
                const parsed = raw
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                updateInstructor({ specialties: parsed });
              }}
              placeholder="z. B. Klasse B & B197, Motorrad A/A2/A1, Ferienkurse"
              className={INPUT_CLASS}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="inst-quote" className={LABEL_CLASS}>
              Zitat / Leitspruch
            </label>
            <textarea
              id="inst-quote"
              rows={4}
              value={instructor.quote}
              onChange={(e) => updateInstructor({ quote: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. FAQS                                                                    */
/* -------------------------------------------------------------------------- */

interface FaqsTabProps {
  faqs: FaqItem[];
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function FaqsTab({ faqs, onChange }: FaqsTabProps) {
  function updateFaq(id: string, patch: Partial<FaqItem>) {
    onChange((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function addFaq() {
    const newFaq: FaqItem = {
      id: `faq-${Date.now()}`,
      category: "ablauf",
      question: "Neue häufige Frage?",
      answer: "Antwort hier eingeben.",
    };
    onChange((prev) => ({
      ...prev,
      faqs: [...prev.faqs, newFaq],
    }));
  }

  function deleteFaq(id: string) {
    onChange((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((item) => item.id !== id),
    }));
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Häufige Fragen (FAQ)
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Fragen und Antworten für Fahrschüler und Eltern bearbeiten oder neu
            anlegen.
          </p>
        </div>

        <button
          type="button"
          onClick={addFaq}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Neue FAQ
        </button>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <article key={faq.id} className={CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/10 pb-3">
              <span className="text-xs font-semibold tracking-wider text-[#757575] uppercase tabular-nums">
                FAQ #{index + 1}
              </span>
              <button
                type="button"
                onClick={() => deleteFaq(faq.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Löschen
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px]">
              <div>
                <label htmlFor={`faq-q-${faq.id}`} className={LABEL_CLASS}>
                  Frage
                </label>
                <input
                  id={`faq-q-${faq.id}`}
                  type="text"
                  value={faq.question}
                  onChange={(e) =>
                    updateFaq(faq.id, { question: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`faq-cat-${faq.id}`} className={LABEL_CLASS}>
                  Kategorie
                </label>
                <select
                  id={`faq-cat-${faq.id}`}
                  value={faq.category}
                  onChange={(e) =>
                    updateFaq(faq.id, {
                      category: e.target.value as FaqItem["category"],
                    })
                  }
                  className={INPUT_CLASS}
                >
                  {FAQ_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor={`faq-a-${faq.id}`} className={LABEL_CLASS}>
                  Antwort
                </label>
                <textarea
                  id={`faq-a-${faq.id}`}
                  rows={3}
                  value={faq.answer}
                  onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </article>
        ))}

        {faqs.length === 0 && (
          <div className={`${CARD_CLASS} text-center text-sm text-[#757575]`}>
            Noch keine FAQs vorhanden.
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. BEWERTUNGEN                                                             */
/* -------------------------------------------------------------------------- */

interface TestimonialsTabProps {
  testimonials: Testimonial[];
  onChange: (updater: (prev: SiteContent) => SiteContent) => void;
}

export function TestimonialsTab({
  testimonials,
  onChange,
}: TestimonialsTabProps) {
  function updateTestimonial(id: string, patch: Partial<Testimonial>) {
    onChange((prev) => ({
      ...prev,
      testimonials: prev.testimonials.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function addTestimonial() {
    const newItem: Testimonial = {
      id: `review-${Date.now()}`,
      author: "Neuer Fahrschüler",
      licenseClass: "Klasse B",
      branchId: "engelsdorf",
      rating: 5,
      date: "Aktuell",
      text: "Super Fahrschule, geduldige Erklärung und direkt beim ersten Mal bestanden!",
    };
    onChange((prev) => ({
      ...prev,
      testimonials: [...prev.testimonials, newItem],
    }));
  }

  function deleteTestimonial(id: string) {
    onChange((prev) => ({
      ...prev,
      testimonials: prev.testimonials.filter((item) => item.id !== id),
    }));
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#111111] uppercase sm:text-3xl">
            Bewertungen & Stimmen
          </h2>
          <p className="mt-1 text-sm text-[#757575]">
            Echte Rückmeldungen von Fahrschülern verwalten und neue Bewertungen
            ergänzen.
          </p>
        </div>

        <button
          type="button"
          onClick={addTestimonial}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#ECF0F1] uppercase transition-colors hover:bg-[#FE7D21] hover:text-[#FFFFFF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Neue Bewertung
        </button>
      </div>

      <div className="space-y-4">
        {testimonials.map((item) => (
          <article key={item.id} className={CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/10 pb-3">
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`${item.rating} von 5 Sternen`}
                >
                  {([1, 2, 3, 4, 5] as const).map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() =>
                        updateTestimonial(item.id, { rating: starValue })
                      }
                      aria-label={`${starValue} ${starValue === 1 ? "Stern" : "Sterne"} auswählen`}
                      className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          starValue <= item.rating
                            ? "fill-[#FE7D21] text-[#FE7D21]"
                            : "text-[#111111]/20"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
                <span className="text-sm font-semibold text-[#111111]">
                  {item.author}
                </span>
              </div>

              <button
                type="button"
                onClick={() => deleteTestimonial(item.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Löschen
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor={`rev-author-${item.id}`} className={LABEL_CLASS}>
                  Name / Autor
                </label>
                <input
                  id={`rev-author-${item.id}`}
                  type="text"
                  value={item.author}
                  onChange={(e) =>
                    updateTestimonial(item.id, { author: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`rev-class-${item.id}`} className={LABEL_CLASS}>
                  Führerscheinklasse
                </label>
                <input
                  id={`rev-class-${item.id}`}
                  type="text"
                  value={item.licenseClass}
                  onChange={(e) =>
                    updateTestimonial(item.id, { licenseClass: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`rev-date-${item.id}`} className={LABEL_CLASS}>
                  Datum / Zeitraum
                </label>
                <input
                  id={`rev-date-${item.id}`}
                  type="text"
                  value={item.date}
                  onChange={(e) =>
                    updateTestimonial(item.id, { date: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`rev-rating-${item.id}`} className={LABEL_CLASS}>
                  Sterne (1–5)
                </label>
                <select
                  id={`rev-rating-${item.id}`}
                  value={item.rating}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    const safeRating: Testimonial["rating"] =
                      parsed === 1 ||
                      parsed === 2 ||
                      parsed === 3 ||
                      parsed === 4 ||
                      parsed === 5
                        ? parsed
                        : 5;
                    updateTestimonial(item.id, { rating: safeRating });
                  }}
                  className={`${INPUT_CLASS} tabular-nums`}
                >
                  <option value={5}>5 Sterne</option>
                  <option value={4}>4 Sterne</option>
                  <option value={3}>3 Sterne</option>
                  <option value={2}>2 Sterne</option>
                  <option value={1}>1 Stern</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor={`rev-text-${item.id}`} className={LABEL_CLASS}>
                  Bewertungstext
                </label>
                <textarea
                  id={`rev-text-${item.id}`}
                  rows={3}
                  value={item.text}
                  onChange={(e) =>
                    updateTestimonial(item.id, { text: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </article>
        ))}

        {testimonials.length === 0 && (
          <div className={`${CARD_CLASS} text-center text-sm text-[#757575]`}>
            Noch keine Bewertungen angelegt.
          </div>
        )}
      </div>
    </section>
  );
}
