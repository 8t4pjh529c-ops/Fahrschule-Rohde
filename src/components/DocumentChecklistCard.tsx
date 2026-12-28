"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCircle2, RotateCcw } from "lucide-react";
import { useContactOverlay } from "@/components/OverlayProvider";

const STORAGE_KEY = "rohde-doc-checklist-v1";

interface ChecklistItem {
  id: string;
  label: string;
  required: boolean;
  tag: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "id-card",
    label: "Gültiger Personalausweis oder Reisepass",
    required: true,
    tag: "Pflicht",
  },
  {
    id: "biometric-photo",
    label: "Biometrisches Passfoto (aktuell)",
    required: true,
    tag: "Pflicht",
  },
  {
    id: "eye-test",
    label: "Sehtest-Bescheinigung (max. 2 Jahre alt)",
    required: true,
    tag: "Pflicht",
  },
  {
    id: "first-aid",
    label: "Nachweis über Erste-Hilfe-Kurs",
    required: true,
    tag: "Pflicht",
  },
  {
    id: "bf17-companions",
    label: "Für BF17: Ausweis- & Führerscheinkopien der Begleitpersonen",
    required: false,
    tag: "Optional · nur bei BF17",
  },
];

const REQUIRED_IDS = CHECKLIST_ITEMS.filter((item) => item.required).map(
  (item) => item.id
);

export function DocumentChecklistCard() {
  const { openOverlay } = useContactOverlay();
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const validIds = new Set(CHECKLIST_ITEMS.map((item) => item.id));
          setCheckedIds(
            parsed.filter(
              (entry): entry is string =>
                typeof entry === "string" && validIds.has(entry)
            )
          );
        }
      }
    } catch {
      // Ignore storage access errors (e.g. private mode)
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage write errors
    }
  }, [checkedIds, isHydrated]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setCheckedIds([]);
  };

  const requiredCheckedCount = REQUIRED_IDS.filter((id) =>
    checkedIds.includes(id)
  ).length;
  const totalRequired = REQUIRED_IDS.length;
  const progressPercent = Math.round(
    (requiredCheckedCount / totalRequired) * 100
  );
  const allRequiredReady = requiredCheckedCount === totalRequired;

  return (
    <div
      aria-labelledby="doc-checklist-heading"
      className="rounded-[24px] bg-[#FFFFFF] p-5 text-[#111111] shadow-[0_12px_36px_rgba(17,17,17,0.05)] ring-1 ring-[#111111]/8 sm:p-8"
    >
      {/* Header & Reset */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FE7D21]">
            BEHÖRDENANTRAG · LEIPZIG
          </p>
          <h3
            id="doc-checklist-heading"
            className="mt-2 font-display text-[clamp(2rem,4.5vw,3.25rem)] uppercase leading-[0.95] tracking-tight text-[#111111]"
          >
            WAS BRAUCHE ICH ZUR ANMELDUNG?
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#757575]">
            Hake ab, was du bereits zusammen hast — dein Fortschritt wird lokal
            im Browser gespeichert.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={checkedIds.length === 0}
          className="inline-flex min-h-[44px] w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#ECF0F1] px-4 py-2 text-xs font-bold text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[#ECF0F1] disabled:hover:text-[#111111]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Zurücksetzen</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[#111111] tabular-nums">
            {requiredCheckedCount} / {totalRequired} Pflicht-Dokumente bereit
          </span>
          <span className="text-[#FE7D21] tabular-nums">{progressPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={requiredCheckedCount}
          aria-valuemin={0}
          aria-valuemax={totalRequired}
          aria-label="Fortschritt der Pflicht-Dokumente für die Anmeldung"
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ECF0F1]"
        >
          <motion.div
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full bg-[#FE7D21]"
          />
        </div>
      </div>

      {/* 5 Interactive Checkable Items */}
      <ul className="mt-6 grid grid-cols-1 gap-2.5">
        {CHECKLIST_ITEMS.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleItem(item.id)}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FE7D21] ${
                  isChecked
                    ? "border-[#FE7D21] bg-[#FE7D21]/8 text-[#111111]"
                    : "border-[#111111]/10 bg-[#ECF0F1]/55 text-[#111111] hover:border-[#111111]/25 hover:bg-[#ECF0F1]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isChecked
                        ? "border-[#FE7D21] bg-[#FE7D21] text-[#111111]"
                        : "border-[#111111]/30 bg-[#FFFFFF] text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <span
                    className={`text-sm font-semibold leading-snug sm:text-[15px] ${
                      isChecked ? "line-through opacity-75" : ""
                    }`}
                  >
                    {item.label}
                  </span>
                </span>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    item.required
                      ? isChecked
                        ? "bg-[#FE7D21] text-[#111111]"
                        : "bg-[#111111]/8 text-[#111111]"
                      : "bg-[#111111]/6 text-[#757575]"
                  }`}
                >
                  {item.tag}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Celebration Strip when all 4 Pflicht-Dokumente are checked */}
      <AnimatePresence initial={false}>
        {allRequiredReady && (
          <motion.div
            initial={{ opacity: 0, y: 10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#111111] px-5 py-4 text-[#FFFFFF] sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className="h-6 w-6 shrink-0 text-[#FE7D21]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display text-lg uppercase tracking-wide text-[#FFFFFF] sm:text-xl">
                    Alles startklar für deinen Antrag!
                  </p>
                  <p className="text-xs text-[#ECF0F1]/75 sm:text-sm">
                    Melde dich jetzt unverbindlich bei Stefan Rohde an — wir
                    starten direkt mit deinem Antrag in Leipzig.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openOverlay()}
                className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#FE7D21] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#E56910] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FE7D21] sm:w-auto"
              >
                <span>Jetzt starten ↗</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
