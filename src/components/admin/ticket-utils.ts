import type {
  RegistrationRecord,
  RegistrationStatus,
  TicketChecklist,
  TicketPriority,
} from "@/lib/site-data-schema";

export const STATUS_META: Record<
  RegistrationStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  neu: {
    label: "Neu",
    shortLabel: "Neu",
    badgeClass: "bg-[#FE7D21]/15 text-[#C85606] border-[#FE7D21]/35",
    dotClass: "bg-[#FE7D21]",
  },
  kontaktiert: {
    label: "Kontaktiert",
    shortLabel: "Kontaktiert",
    badgeClass: "bg-sky-500/12 text-sky-800 border-sky-500/30",
    dotClass: "bg-sky-500",
  },
  unterlagen: {
    label: "Unterlagen offen",
    shortLabel: "Unterlagen",
    badgeClass: "bg-amber-500/15 text-amber-900 border-amber-500/35",
    dotClass: "bg-amber-500",
  },
  angemeldet: {
    label: "Angemeldet",
    shortLabel: "Angemeldet",
    badgeClass: "bg-emerald-500/15 text-emerald-800 border-emerald-500/30",
    dotClass: "bg-emerald-500",
  },
  archiviert: {
    label: "Archiviert",
    shortLabel: "Archiv",
    badgeClass: "bg-[#111111]/8 text-[#757575] border-[#111111]/15",
    dotClass: "bg-[#757575]",
  },
};

export const PRIORITY_META: Record<
  TicketPriority,
  {
    label: string;
    weight: number;
    badgeClass: string;
  }
> = {
  normal: {
    label: "Normal",
    weight: 1,
    badgeClass: "bg-[#ECF0F1] text-[#555555] border-[#111111]/10",
  },
  hoch: {
    label: "Hoch",
    weight: 2,
    badgeClass: "bg-amber-500/15 text-amber-900 border-amber-500/35",
  },
  dringend: {
    label: "Dringend",
    weight: 3,
    badgeClass: "bg-red-500/15 text-red-700 border-red-500/35",
  },
};

export const CHECKLIST_ITEMS: Array<{
  key: keyof TicketChecklist;
  label: string;
  hint: string;
}> = [
  { key: "sehtest", label: "Sehtest", hint: "Bescheinigung vom Optiker" },
  { key: "erste_hilfe", label: "Erste-Hilfe-Kurs", hint: "Nachweis (9 UE)" },
  { key: "passbild", label: "Biometrisches Passbild", hint: "Aktuelles Foto" },
  { key: "antrag", label: "Führerscheinantrag", hint: "Beim Amt eingereicht" },
];

export function countChecklistDone(checklist: TicketChecklist): number {
  return CHECKLIST_ITEMS.reduce(
    (sum, item) => sum + (checklist[item.key] ? 1 : 0),
    0,
  );
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "—";
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

export function formatBirthDateWithAge(
  isoDate: string | null | undefined,
): string {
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
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y} (${age} J.)`;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIsoLocal(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export type FollowUpState = "none" | "overdue" | "today" | "upcoming";

export function getFollowUpState(
  followUpDate: string | null,
  status: RegistrationStatus,
): FollowUpState {
  if (!followUpDate || status === "angemeldet" || status === "archiviert") {
    return "none";
  }
  const today = getTodayIsoLocal();
  if (followUpDate < today) return "overdue";
  if (followUpDate === today) return "today";
  return "upcoming";
}

export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned || phone}`;
}

export function buildWhatsAppHref(item: RegistrationRecord): string {
  let digits = item.phone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = `49${digits.slice(1)}`;
  }

  const text = [
    `Hallo ${item.first_name},`,
    `vielen Dank für deine Online-Voranmeldung (${item.booking_ref}) bei der Fahrschule Stefan Rohde für ${item.license_class_label} (${item.holiday_course})!`,
    `Wann passt es dir kurz telefonisch oder vor Ort für die nächsten Schritte?`,
    `Viele Grüße, Stefan Rohde`,
  ].join("\n");

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildMailtoHref(item: RegistrationRecord): string {
  const subject = `Deine Voranmeldung ${item.booking_ref} — Fahrschule Stefan Rohde`;
  const body = [
    `Hallo ${item.first_name} ${item.last_name},`,
    ``,
    `vielen Dank für deine unverbindliche Voranmeldung bei der Fahrschule Stefan Rohde in Leipzig-Engelsdorf!`,
    ``,
    `Deine Angaben:`,
    `- Referenz: ${item.booking_ref}`,
    `- Klasse: ${item.license_class_label}`,
    `- Ferienkurs: ${item.holiday_course}`,
    ``,
    `Melde dich gern kurz telefonisch unter 0173 / 3701144 oder antworte auf diese E-Mail, dann besprechen wir alle Unterlagen und deinen Start.`,
    ``,
    `Viele Grüße`,
    `Stefan Rohde`,
    `Fahrschule Stefan Rohde · Engelsdorfer Str. 263, 04319 Leipzig`,
  ].join("\n");

  return `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function escapeCsvCell(value: string): string {
  const raw = value.replace(/\r?\n/g, " ");
  // Prevent CSV formula injection in Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportTicketsToCsv(tickets: RegistrationRecord[]): void {
  const headers = [
    "Referenz",
    "Status",
    "Prioritaet",
    "Vorname",
    "Nachname",
    "Geburtsdatum",
    "E-Mail",
    "Telefon",
    "Klasse",
    "Ferienkurs",
    "Wunsch-Start",
    "Wiedervorlage",
    "Unterlagen",
    "Notizen",
    "Eingegangen",
  ];

  const rows = tickets.map((item) => [
    item.booking_ref,
    STATUS_META[item.status].label,
    PRIORITY_META[item.priority].label,
    item.first_name,
    item.last_name,
    formatShortDate(item.birth_date),
    item.email,
    item.phone,
    item.license_class_label,
    item.holiday_course,
    item.start_month,
    formatShortDate(item.follow_up_date),
    `${countChecklistDone(item.checklist)}/4`,
    item.notes || item.activity_log.map((a) => a.text).join(" | "),
    formatDateTime(item.created_at),
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(";"))
      .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fahrschule-rohde-tickets-${getTodayIsoLocal()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
