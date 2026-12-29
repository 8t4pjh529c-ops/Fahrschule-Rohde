"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { type LicenseClass } from "@/data/driving-school";
import { useSiteContent } from "@/components/SiteContentProvider";
import { useContactOverlay } from "@/components/OverlayProvider";
import { BrandConfettiBurst } from "@/components/MotionPrimitives";

type WizardStep = 1 | 2 | 3;

interface FormState {
  firstName: string;
  lastName: string;
  birthDate: string;
  email: string;
  phone: string;
  startMonth: string;
  privacyAccepted: boolean;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

const START_MONTH_OPTIONS = [
  "Sofort / Nächstmöglich",
  "Nächster Monat",
  "In 2 Monaten",
  "Nächste Schulferien",
  "Flexibel nach Beratung",
] as const;

const INITIAL_FORM: FormState = {
  firstName: "",
  lastName: "",
  birthDate: "",
  email: "",
  phone: "",
  startMonth: START_MONTH_OPTIONS[0],
  privacyAccepted: false,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatBirthDateDe(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

function isPlausibleBirthDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return false;
  }
  const now = new Date();
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age -= 1;
  }
  return age >= 14 && age <= 100;
}

function RohdeWordmarkWhite() {
  return (
    <svg
      viewBox="0 0 184 36"
      className="h-7 w-auto text-[#FFFFFF] sm:h-8"
      role="img"
      aria-label="ROHDE"
    >
      <text
        x="0"
        y="30"
        fill="currentColor"
        fontFamily="var(--font-display), Impact, sans-serif"
        fontSize="36"
        letterSpacing="1.2"
      >
        ROHDE
      </text>
    </svg>
  );
}

export function ContactOverlay() {
  const { licenseClasses, theorySchedule, branch, schoolInfo } = useSiteContent();
  const { isOpen, preselectedClassId, preselectedHolidayId, closeOverlay } =
    useContactOverlay();
  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const classById = useMemo(
    () => new Map<string, LicenseClass>(licenseClasses.map((item) => [item.id, item])),
    [licenseClasses],
  );

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    licenseClasses.find((item) => item.id === "klasse-b197")?.id ??
      licenseClasses[0]?.id ??
      "klasse-b197",
  );
  const [selectedHolidayId, setSelectedHolidayId] = useState<string>(
    theorySchedule[0]?.id ?? "ferien-winter",
  );
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [isPersisted, setIsPersisted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedHoliday =
    theorySchedule.find((item) => item.id === selectedHolidayId) ??
    theorySchedule[0];

  useEffect(() => {
    if (!isOpen) return;
    let shouldReset = false;
    if (preselectedClassId && classById.has(preselectedClassId)) {
      setSelectedClassId(preselectedClassId);
      shouldReset = true;
    }
    if (
      preselectedHolidayId &&
      theorySchedule.some((item) => item.id === preselectedHolidayId)
    ) {
      setSelectedHolidayId(preselectedHolidayId);
      shouldReset = true;
    }
    if (shouldReset) {
      setStep(1);
      setBookingRef(null);
      setIsPersisted(false);
      setSubmitError(null);
    }
  }, [isOpen, preselectedClassId, preselectedHolidayId, classById, theorySchedule]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeOverlay();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, closeOverlay]);

  const selectedClass = classById.get(selectedClassId) ?? licenseClasses[0];
  const selectedBranch = branch;

  function updateField<K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function validateStepTwo(): boolean {
    const nextErrors: FieldErrors = {};

    if (!form.firstName.trim()) {
      nextErrors.firstName = "Bitte gib deinen Vornamen ein.";
    }
    if (!form.lastName.trim()) {
      nextErrors.lastName = "Bitte gib deinen Nachnamen ein.";
    }
    if (!form.birthDate.trim()) {
      nextErrors.birthDate = "Bitte gib dein Geburtsdatum ein.";
    } else if (!isPlausibleBirthDate(form.birthDate.trim())) {
      nextErrors.birthDate =
        "Bitte gib ein gültiges Geburtsdatum ein (Mindestalter 14 Jahre).";
    }
    if (!form.email.trim() || !EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
    }
    if (form.phone.trim().replace(/\D/g, "").length < 6) {
      nextErrors.phone = "Bitte gib eine gültige Telefonnummer ein.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleNextFromStepTwo() {
    if (validateStepTwo()) {
      setStep(3);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!form.privacyAccepted) {
      setErrors({
        privacyAccepted:
          "Bitte bestätige den Datenschutzhinweis, um fortzufahren.",
      });
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    const licenseClassLabel = `Klasse ${selectedClass.code} — ${selectedClass.name}`;
    const holidayCourse = selectedHoliday
      ? `${selectedHoliday.day.replace(" Sachsen", "")}${
          selectedHoliday.dateRange ? ` (${selectedHoliday.dateRange})` : ""
        }`
      : "Nach Absprache";

    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          licenseClassId: selectedClass.id,
          licenseClassLabel,
          holidayCourse,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          birthDate: form.birthDate.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          startMonth: form.startMonth,
          website_hp: "",
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        bookingRef?: string;
        persisted?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok || !data.bookingRef) {
        setSubmitError(
          data?.error ??
            `Deine Voranmeldung konnte gerade nicht gesendet werden. Bitte versuche es erneut oder ruf uns direkt unter ${schoolInfo.phone} an.`,
        );
        return;
      }

      setIsPersisted(Boolean(data.persisted));
      setBookingRef(data.bookingRef);
    } catch {
      setSubmitError(
        `Verbindungsfehler beim Senden deiner Voranmeldung. Bitte prüfe deine Internetverbindung oder ruf uns direkt unter ${schoolInfo.phone} an.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError(null);
    setIsPersisted(false);
    setStep(1);
    setBookingRef(null);
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-title`}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[90] overflow-y-auto bg-[#FE7D21] text-[#ECF0F1]"
        >
          <div className="mx-auto flex min-h-full max-w-7xl flex-col px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4">
              <Link
                href="/"
                onClick={closeOverlay}
                aria-label="Fahrschule Rohde Startseite"
                className="inline-flex items-center rounded-full focus-visible:outline-[#111111]"
              >
                <RohdeWordmarkWhite />
              </Link>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeOverlay}
                aria-label="Dialog schließen"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#FFFFFF] px-5 text-sm font-semibold text-[#111111] shadow-sm transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] focus-visible:outline-[#111111]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Schließen</span>
              </button>
            </div>

            {/* Two-Column Editorial Content */}
            <div className="my-auto grid grid-cols-1 items-start gap-10 py-8 lg:grid-cols-12 lg:gap-12 lg:py-12">
              {/* Left Column: Giant Display Headline + Real Contact Details */}
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <h2
                    id={`${baseId}-title`}
                    className="font-[family-name:var(--font-display)] text-[clamp(3.25rem,8vw,6.25rem)] uppercase leading-[1.12] tracking-[-0.02em] text-[#ECF0F1]"
                  >
                    BEREIT FÜR
                    <br />
                    DEINEN
                    <br />
                    FÜHRERSCHEIN?
                  </h2>
                  <p className="mt-5 text-lg font-medium text-[#111111]/85 sm:text-xl">
                    oder einfach kurz Hallo sagen!
                  </p>
                </div>

                <div className="mt-8 space-y-5 border-t border-[#111111]/15 pt-6 text-[#111111]">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <a
                      href={schoolInfo.phoneHref}
                      className="inline-flex items-center gap-2.5 text-base font-bold text-[#111111] transition-opacity hover:opacity-75 focus-visible:outline-[#111111]"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-[#FFFFFF]">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="tabular-nums">{schoolInfo.phone}</span>
                    </a>

                    <a
                      href={`mailto:${schoolInfo.email}`}
                      className="inline-flex items-center gap-2.5 text-base font-bold text-[#111111] transition-opacity hover:opacity-75 focus-visible:outline-[#111111]"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-[#FFFFFF]">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span>{schoolInfo.email}</span>
                    </a>
                  </div>

                  <div className="rounded-2xl bg-[#111111]/10 p-4 text-xs text-[#111111]">
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{selectedBranch.name}</span>
                    </p>
                    <p className="mt-1.5 text-[#111111]/85">
                      {selectedBranch.street}, {selectedBranch.postalCode}{" "}
                      {selectedBranch.city}
                    </p>
                    <p className="mt-1.5 font-semibold text-[#111111]/90">
                      Theorie: 1-Wochen-Ferienkurse in den Schulferien (Sachsen) ·
                      Beratung &amp; Anmeldung telefonisch nach Vereinbarung
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean #FFFFFF 3-Step Online-Voranmeldung Card */}
              <div className="lg:col-span-6">
                <div className="rounded-[24px] bg-[#FFFFFF] p-5 text-[#111111] shadow-[0_24px_60px_rgba(17,17,17,0.18)] sm:p-8">
                  {bookingRef ? (
                    <div className="relative space-y-6 py-2">
                      <BrandConfettiBurst />
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FE7D21]/15 text-[#FE7D21]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-[#FE7D21]">
                          Voranmeldung erstellt
                        </p>
                        <h3 className="mt-1 font-[family-name:var(--font-display)] text-3xl uppercase leading-[0.95] tracking-[-0.02em] text-[#111111] sm:text-4xl">
                          WILLKOMMEN BEI ROHDE!
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#757575]">
                          Danke, {form.firstName}! Deine unverbindliche Anfrage für{" "}
                          <strong className="text-[#111111]">
                            Klasse {selectedClass.code} ({selectedClass.name})
                          </strong>{" "}
                          am Standort{" "}
                          <strong className="text-[#111111]">
                            {selectedBranch.shortName}
                          </strong>{" "}
                          ist bereit.
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#ECF0F1] p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#757575]">
                          Deine Referenznummer
                        </p>
                        <p className="mt-1 font-[family-name:var(--font-display)] text-2xl tracking-wide text-[#111111] tabular-nums">
                          {bookingRef}
                        </p>
                        {isPersisted ? (
                          <p className="mt-2 text-xs font-semibold text-[#111111]">
                            Deine Voranmeldung ist bei {schoolInfo.name} eingegangen! Wir melden uns zeitnah telefonisch oder per E-Mail bei dir.
                          </p>
                        ) : (
                          <p className="mt-2 text-xs text-[#757575]">
                            Hinweis: Lokale Demo-Bestätigung — für verbindliche Termine ruf
                            uns gern direkt unter {schoolInfo.phone} an.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={closeOverlay}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#FE7D21]"
                        >
                          <span>Zurück zur Website</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ECF0F1] px-5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#E2E7E9]"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          <span>Neue Anfrage</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="border-b border-black/10 pb-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-widest text-[#FE7D21]">
                            Online-Voranmeldung
                          </p>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-[#ECF0F1] px-3 py-1 text-xs font-bold tabular-nums text-[#111111]">
                            Schritt {step} / 3
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-[#111111]">
                          In 3 Schritten unverbindlich starten
                        </h3>
                      </div>

                      {/* Step Indicator Pills */}
                      <div
                        className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2"
                        aria-label="Fortschritt"
                      >
                        {(
                          [
                            { id: 1, label: "1. Kurs" },
                            { id: 2, label: "2. Daten" },
                            { id: 3, label: "3. Senden" },
                          ] as const
                        ).map((item) => {
                          const isCurrent = step === item.id;
                          const isCompleted = step > item.id;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                                isCurrent
                                  ? "bg-[#111111] text-[#FFFFFF]"
                                  : isCompleted
                                    ? "bg-[#FE7D21]/15 text-[#FE7D21]"
                                    : "bg-[#ECF0F1] text-[#757575]"
                              }`}
                            >
                              {isCompleted ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : null}
                              <span>{item.label}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Step 1: Class + Branch + Format */}
                      {step === 1 ? (
                        <div className="mt-6 space-y-5">
                          <div>
                            <label
                              htmlFor={`${baseId}-class`}
                              className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                            >
                              Führerscheinklasse
                            </label>
                            <select
                              id={`${baseId}-class`}
                              value={selectedClassId}
                              onChange={(event) =>
                                setSelectedClassId(event.target.value)
                              }
                              className="mt-2 h-12 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/60 px-4 text-sm font-semibold text-[#111111] transition-colors hover:border-black/30 focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                            >
                              {licenseClasses.map((item) => (
                                <option key={item.id} value={item.id}>
                                  Klasse {item.code} — {item.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rounded-xl border border-black/10 bg-[#ECF0F1]/60 px-3.5 py-3 text-xs text-[#111111]">
                            <p className="font-bold uppercase tracking-wider text-[#757575]">
                              Standort
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 font-bold text-[#111111]">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-[#FE7D21]"
                                aria-hidden="true"
                              />
                              <span>
                                {selectedBranch.street},{" "}
                                {selectedBranch.postalCode}{" "}
                                {selectedBranch.city} ({selectedBranch.shortName})
                              </span>
                            </p>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#757575]">
                              <Calendar
                                className="h-3.5 w-3.5 text-[#FE7D21]"
                                aria-hidden="true"
                              />
                              <span>
                                Theorie-Ferienkurs (1 Woche · Schulferien Sachsen)
                              </span>
                            </p>
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {theorySchedule.map((holiday) => {
                                const active = selectedHolidayId === holiday.id;
                                return (
                                  <button
                                    key={holiday.id}
                                    type="button"
                                    onClick={() =>
                                      setSelectedHolidayId(holiday.id)
                                    }
                                    aria-pressed={active}
                                    className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                                      active
                                        ? "border-[#FE7D21] bg-[#FE7D21]/10 text-[#111111]"
                                        : "border-black/10 bg-[#ECF0F1]/60 text-[#111111] hover:border-black/25"
                                    }`}
                                  >
                                    <span className="block text-xs font-bold">
                                      {holiday.day.replace(" Sachsen", "")}
                                    </span>
                                    <span className="mt-0.5 block text-[11px] tabular-nums text-[#757575]">
                                      {holiday.dateRange ?? "1 Woche kompakt"}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-black/10 bg-[#ECF0F1]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#111111]">
                              <Clock
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FE7D21]"
                                aria-hidden="true"
                              />
                              <span>
                                <strong className="font-bold">Praxis:</strong>{" "}
                                Immer flexibel nach Absprache — Fahrstunden
                                vereinbarst du direkt mit Stefan Rohde, so wie
                                es zeitlich passt.
                              </span>
                            </p>
                          </div>

                          <div className="flex justify-end pt-2">
                            <button
                              type="button"
                              onClick={() => setStep(2)}
                              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#FE7D21]"
                            >
                              <span>Weiter zu deinen Daten</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Step 2: Personal Details */}
                      {step === 2 ? (
                        <div className="mt-6 space-y-4">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`${baseId}-firstName`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                Vorname *
                              </label>
                              <input
                                id={`${baseId}-firstName`}
                                type="text"
                                autoComplete="given-name"
                                value={form.firstName}
                                onChange={(e) =>
                                  updateField("firstName", e.target.value)
                                }
                                aria-invalid={Boolean(errors.firstName)}
                                aria-describedby={
                                  errors.firstName
                                    ? `${baseId}-firstName-err`
                                    : undefined
                                }
                                placeholder="Max"
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              />
                              {errors.firstName ? (
                                <p
                                  id={`${baseId}-firstName-err`}
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-600"
                                >
                                  {errors.firstName}
                                </p>
                              ) : null}
                            </div>

                            <div>
                              <label
                                htmlFor={`${baseId}-lastName`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                Nachname *
                              </label>
                              <input
                                id={`${baseId}-lastName`}
                                type="text"
                                autoComplete="family-name"
                                value={form.lastName}
                                onChange={(e) =>
                                  updateField("lastName", e.target.value)
                                }
                                aria-invalid={Boolean(errors.lastName)}
                                aria-describedby={
                                  errors.lastName
                                    ? `${baseId}-lastName-err`
                                    : undefined
                                }
                                placeholder="Mustermann"
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              />
                              {errors.lastName ? (
                                <p
                                  id={`${baseId}-lastName-err`}
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-600"
                                >
                                  {errors.lastName}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`${baseId}-email`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                E-Mail *
                              </label>
                              <input
                                id={`${baseId}-email`}
                                type="email"
                                autoComplete="email"
                                value={form.email}
                                onChange={(e) =>
                                  updateField("email", e.target.value)
                                }
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={
                                  errors.email ? `${baseId}-email-err` : undefined
                                }
                                placeholder="name@beispiel.de"
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              />
                              {errors.email ? (
                                <p
                                  id={`${baseId}-email-err`}
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-600"
                                >
                                  {errors.email}
                                </p>
                              ) : null}
                            </div>

                            <div>
                              <label
                                htmlFor={`${baseId}-phone`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                Telefon / Mobil *
                              </label>
                              <input
                                id={`${baseId}-phone`}
                                type="tel"
                                autoComplete="tel"
                                value={form.phone}
                                onChange={(e) =>
                                  updateField("phone", e.target.value)
                                }
                                aria-invalid={Boolean(errors.phone)}
                                aria-describedby={
                                  errors.phone ? `${baseId}-phone-err` : undefined
                                }
                                placeholder="0170 1234567"
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm text-[#111111] placeholder:text-[#757575]/70 focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              />
                              {errors.phone ? (
                                <p
                                  id={`${baseId}-phone-err`}
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-600"
                                >
                                  {errors.phone}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`${baseId}-birthDate`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                Geburtsdatum *
                              </label>
                              <input
                                id={`${baseId}-birthDate`}
                                type="date"
                                autoComplete="bday"
                                value={form.birthDate}
                                max={new Date().toISOString().split("T")[0]}
                                min="1925-01-01"
                                onChange={(e) =>
                                  updateField("birthDate", e.target.value)
                                }
                                aria-invalid={Boolean(errors.birthDate)}
                                aria-describedby={
                                  errors.birthDate
                                    ? `${baseId}-birthDate-err`
                                    : undefined
                                }
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm font-medium text-[#111111] tabular-nums focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              />
                              {errors.birthDate ? (
                                <p
                                  id={`${baseId}-birthDate-err`}
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-600"
                                >
                                  {errors.birthDate}
                                </p>
                              ) : null}
                            </div>

                            <div>
                              <label
                                htmlFor={`${baseId}-startMonth`}
                                className="block text-xs font-bold uppercase tracking-wider text-[#757575]"
                              >
                                Wunsch-Startzeitpunkt
                              </label>
                              <select
                                id={`${baseId}-startMonth`}
                                value={form.startMonth}
                                onChange={(e) =>
                                  updateField("startMonth", e.target.value)
                                }
                                className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#ECF0F1]/55 px-3.5 text-sm font-medium text-[#111111] focus:border-[#FE7D21] focus:bg-[#FFFFFF]"
                              >
                                {START_MONTH_OPTIONS.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ECF0F1] px-5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#E2E7E9]"
                            >
                              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                              <span>Zurück</span>
                            </button>

                            <button
                              type="button"
                              onClick={handleNextFromStepTwo}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#FE7D21]"
                            >
                              <span>Zur Übersicht</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Step 3: Summary & Privacy Submit */}
                      {step === 3 ? (
                        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                          <div className="rounded-2xl bg-[#ECF0F1] p-4 text-sm">
                            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div>
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#757575]">
                                  Klasse
                                </dt>
                                <dd className="font-bold text-[#111111]">
                                  {selectedClass.code} — {selectedClass.name}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#757575]">
                                  Theorie &amp; Praxis
                                </dt>
                                <dd className="font-bold text-[#111111]">
                                  {selectedHoliday
                                    ? `${selectedHoliday.day.replace(" Sachsen", "")}${
                                        selectedHoliday.dateRange
                                          ? ` (${selectedHoliday.dateRange})`
                                          : ""
                                      }`
                                    : "Nach Absprache"}{" "}
                                  · Praxis flexibel
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#757575]">
                                  Name &amp; Geburtsdatum
                                </dt>
                                <dd className="font-medium text-[#111111]">
                                  {form.firstName} {form.lastName}
                                  {form.birthDate ? (
                                    <span className="text-[#757575] tabular-nums">
                                      {" "}
                                      · geb. {formatBirthDateDe(form.birthDate)}
                                    </span>
                                  ) : null}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#757575]">
                                  Kontakt &amp; Start
                                </dt>
                                <dd className="font-medium text-[#111111]">
                                  {form.phone} · {form.startMonth}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <div>
                            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#757575]">
                              <input
                                type="checkbox"
                                checked={form.privacyAccepted}
                                onChange={(e) =>
                                  updateField("privacyAccepted", e.target.checked)
                                }
                                aria-invalid={Boolean(errors.privacyAccepted)}
                                aria-describedby={
                                  errors.privacyAccepted
                                    ? `${baseId}-privacy-err`
                                    : undefined
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 rounded border-black/25 accent-[#FE7D21]"
                              />
                              <span>
                                Ich habe die{" "}
                                <Link
                                  href="/datenschutz"
                                  onClick={closeOverlay}
                                  className="font-semibold text-[#111111] underline decoration-[#FE7D21] underline-offset-2 hover:text-[#FE7D21]"
                                >
                                  Datenschutzerklärung
                                </Link>{" "}
                                gelesen. Die Voranmeldung ist unverbindlich und kostenlos.
                              </span>
                            </label>
                            {errors.privacyAccepted ? (
                              <p
                                id={`${baseId}-privacy-err`}
                                role="alert"
                                className="mt-1.5 text-xs font-medium text-red-600"
                              >
                                {errors.privacyAccepted}
                              </p>
                            ) : null}
                          </div>

                          {submitError ? (
                            <div
                              role="alert"
                              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                            >
                              {submitError}
                            </div>
                          ) : null}

                          <div className="flex items-center justify-between gap-3 pt-1">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => setStep(2)}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ECF0F1] px-5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#E2E7E9] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                              <span>Zurück</span>
                            </button>

                            <button
                              type="submit"
                              disabled={isSubmitting}
                              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FE7D21] px-6 text-sm font-bold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#E56910] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                              {isSubmitting ? (
                                <>
                                  <Loader2
                                    className="h-4 w-4 animate-spin"
                                    aria-hidden="true"
                                  />
                                  <span>Wird gesendet…</span>
                                </>
                              ) : (
                                <>
                                  <Send className="h-4 w-4" aria-hidden="true" />
                                  <span>Unverbindlich anfragen</span>
                                </>
                              )}
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
