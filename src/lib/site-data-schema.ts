import { z } from "zod";
import {
  BRANCHES,
  FAQS,
  INSTRUCTORS,
  LICENSE_CLASSES,
  PRICE_DISCLAIMER,
  SCHOOL_INFO,
  TESTIMONIALS,
  THEORY_SCHEDULE,
  type BranchId,
  type FaqItem,
  type Instructor,
  type LicenseClass,
  type OpeningHour,
  type Testimonial,
  type TheorySession,
} from "@/data/driving-school";

export const BranchIdSchema = z.literal("engelsdorf");

export const LicenseCategoryIdSchema = z.enum([
  "pkw",
  "motorrad",
  "anhaenger",
  "seminare",
]);

export const OpeningHourSchema = z.object({
  label: z.string().trim().min(1).max(120),
  hours: z.string().trim().min(1).max(120),
});

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidBirthDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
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

export const SchoolInfoSchema = z.object({
  name: z.string().trim().min(1).max(160),
  shortName: z.string().trim().min(1).max(100),
  owner: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(1).max(60),
  phoneHref: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(
      /^tel:\+?[0-9\s\-()/]+$/,
      "Telefon-Link muss mit tel: beginnen und darf nur Ziffern enthalten.",
    ),
  email: z.string().trim().email().max(160),
  website: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .refine(
      (value) => !/^(javascript|data|vbscript):/i.test(value),
      "Ungültige Website-Adresse.",
    ),
});

export const SiteBranchSchema = z.object({
  name: z.string().trim().min(1).max(200),
  shortName: z.string().trim().min(1).max(120),
  street: z.string().trim().min(1).max(160),
  postalCode: z.string().trim().min(1).max(20),
  city: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(120),
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      isSafeHttpUrl,
      "Maps-URL muss eine gültige https://- oder http://-Adresse sein.",
    ),
  openingHours: z.array(OpeningHourSchema).max(12),
});

export const ExamFeesSchema = z.object({
  theory: z.number().min(0).max(10000),
  practical: z.number().min(0).max(10000),
  tuevTotal: z.number().min(0).max(10000),
});

export const LicenseClassSchema = z.object({
  id: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(24),
  name: z.string().trim().min(1).max(160),
  category: LicenseCategoryIdSchema,
  minAge: z.number().int().min(14).max(99),
  baseFee: z.number().min(0).max(20000),
  lessonPrice: z.number().min(0).max(5000),
  specialLessonPrice: z.number().min(0).max(5000),
  theoryUnits: z.number().int().min(0).max(100),
  specialLessonsRequired: z.number().int().min(0).max(100),
  examFees: ExamFeesSchema,
  durationHint: z.string().trim().min(1).max(160),
  highlights: z.array(z.string().trim().min(1).max(300)).max(12),
  badge: z.string().trim().max(60).optional(),
  description: z.string().trim().min(1).max(1000),
});

export const TheorySessionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  branchId: BranchIdSchema,
  day: z.string().trim().min(1).max(120),
  dayShort: z.string().trim().min(1).max(16),
  dateRange: z.string().trim().max(120).optional(),
  startIso: z.string().trim().max(40).optional(),
  startTime: z.string().trim().min(1).max(60),
  endTime: z.string().trim().min(1).max(60),
  lessonNumber: z.string().trim().min(1).max(120),
  topic: z.string().trim().min(1).max(400),
  isMotorcycleExtra: z.boolean().optional(),
  instructorName: z.string().trim().min(1).max(120),
  totalSeats: z.number().int().min(0).max(200),
  availableSeats: z.number().int().min(0).max(200),
});

export const InstructorSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(200),
  branchIds: z.array(BranchIdSchema).min(1).max(5),
  specialties: z.array(z.string().trim().min(1).max(160)).max(16),
  experienceYears: z.number().int().min(0).max(80),
  quote: z.string().trim().min(1).max(800),
  initials: z.string().trim().min(1).max(6),
});

export const TestimonialSchema = z.object({
  id: z.string().trim().min(1).max(80),
  author: z.string().trim().min(1).max(120),
  licenseClass: z.string().trim().min(1).max(60),
  branchId: BranchIdSchema,
  rating: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  date: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(1000),
});

export const FaqCategorySchema = z.enum([
  "b197",
  "kosten",
  "ablauf",
  "pruefung",
  "seminare",
  "b196",
]);

export const FaqItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  category: FaqCategorySchema,
  question: z.string().trim().min(1).max(400),
  answer: z.string().trim().min(1).max(2000),
});

export const SiteContentSchema = z.object({
  schoolInfo: SchoolInfoSchema,
  branch: SiteBranchSchema,
  licenseClasses: z.array(LicenseClassSchema).min(1).max(50),
  theorySchedule: z.array(TheorySessionSchema).max(50),
  instructor: InstructorSchema,
  testimonials: z.array(TestimonialSchema).max(50),
  faqs: z.array(FaqItemSchema).max(50),
  priceDisclaimer: z.string().trim().min(1).max(600),
});

export type SiteSchoolInfo = z.infer<typeof SchoolInfoSchema>;

export interface SiteBranch {
  name: string;
  shortName: string;
  street: string;
  postalCode: string;
  city: string;
  district: string;
  mapsUrl: string;
  openingHours: OpeningHour[];
}

export interface SiteContent {
  schoolInfo: SiteSchoolInfo;
  branch: SiteBranch;
  licenseClasses: LicenseClass[];
  theorySchedule: TheorySession[];
  instructor: Instructor;
  testimonials: Testimonial[];
  faqs: FaqItem[];
  priceDisclaimer: string;
}

const DEFAULT_BRANCH = BRANCHES[0];
const DEFAULT_INSTRUCTOR = INSTRUCTORS[0];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  schoolInfo: {
    name: SCHOOL_INFO.name,
    shortName: SCHOOL_INFO.shortName,
    owner: SCHOOL_INFO.owner,
    phone: SCHOOL_INFO.phone,
    phoneHref: SCHOOL_INFO.phoneHref,
    email: SCHOOL_INFO.email,
    website: SCHOOL_INFO.website,
  },
  branch: {
    name: DEFAULT_BRANCH.name,
    shortName: DEFAULT_BRANCH.shortName,
    street: DEFAULT_BRANCH.street,
    postalCode: DEFAULT_BRANCH.postalCode,
    city: DEFAULT_BRANCH.city,
    district: DEFAULT_BRANCH.district,
    mapsUrl: DEFAULT_BRANCH.mapsUrl,
    openingHours: DEFAULT_BRANCH.openingHours.map((item) => ({ ...item })),
  },
  licenseClasses: LICENSE_CLASSES.map((item) => ({
    ...item,
    examFees: { ...item.examFees },
    highlights: [...item.highlights],
  })),
  theorySchedule: THEORY_SCHEDULE.map((item) => ({
    ...item,
    branchId: item.branchId as BranchId,
  })),
  instructor: {
    ...DEFAULT_INSTRUCTOR,
    branchIds: [...DEFAULT_INSTRUCTOR.branchIds],
    specialties: [...DEFAULT_INSTRUCTOR.specialties],
  },
  testimonials: TESTIMONIALS.map((item) => ({ ...item })),
  faqs: FAQS.map((item) => ({ ...item })),
  priceDisclaimer: PRICE_DISCLAIMER,
};

export const REGISTRATION_STATUSES = [
  "neu",
  "kontaktiert",
  "unterlagen",
  "angemeldet",
  "archiviert",
] as const;

export const RegistrationStatusSchema = z.enum(REGISTRATION_STATUSES);

export type RegistrationStatus = z.infer<typeof RegistrationStatusSchema>;

export const TICKET_PRIORITIES = ["normal", "hoch", "dringend"] as const;

export const TicketPrioritySchema = z.enum(TICKET_PRIORITIES);

export type TicketPriority = z.infer<typeof TicketPrioritySchema>;

export const TicketChecklistSchema = z.object({
  sehtest: z.boolean(),
  erste_hilfe: z.boolean(),
  passbild: z.boolean(),
  antrag: z.boolean(),
});

export type TicketChecklist = z.infer<typeof TicketChecklistSchema>;

export const DEFAULT_TICKET_CHECKLIST: TicketChecklist = {
  sehtest: false,
  erste_hilfe: false,
  passbild: false,
  antrag: false,
};

export const TicketActivityEntrySchema = z.object({
  id: z.string().trim().min(1).max(80),
  at: z.string().trim().min(1).max(60),
  type: z.enum(["note", "status", "system"]),
  text: z.string().trim().min(1).max(1500),
});

export type TicketActivityEntry = z.infer<typeof TicketActivityEntrySchema>;

export interface RegistrationRecord {
  id: string;
  booking_ref: string;
  status: RegistrationStatus;
  priority: TicketPriority;
  follow_up_date: string | null;
  checklist: TicketChecklist;
  activity_log: TicketActivityEntry[];
  license_class_id: string;
  license_class_label: string;
  holiday_course: string;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  email: string;
  phone: string;
  start_month: string;
  notes: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export const PublicRegistrationInputSchema = z.object({
  licenseClassId: z.string().trim().min(1, "Bitte wähle eine Führerscheinklasse.").max(80),
  licenseClassLabel: z.string().trim().min(1).max(200),
  holidayCourse: z.string().trim().min(1, "Bitte wähle einen Ferienkurs.").max(200),
  firstName: z.string().trim().min(1, "Bitte gib deinen Vornamen ein.").max(100),
  lastName: z.string().trim().min(1, "Bitte gib deinen Nachnamen ein.").max(100),
  birthDate: z
    .string()
    .trim()
    .refine(
      isValidBirthDate,
      "Bitte gib ein gültiges Geburtsdatum ein (Alter zwischen 14 und 100 Jahren).",
    ),
  email: z.string().trim().email("Bitte gib eine gültige E-Mail-Adresse ein.").max(160),
  phone: z
    .string()
    .trim()
    .min(6, "Bitte gib eine gültige Telefonnummer ein.")
    .max(60)
    .refine(
      (value) => value.replace(/\D/g, "").length >= 6,
      "Bitte gib eine gültige Telefonnummer ein.",
    ),
  startMonth: z.string().trim().min(1).max(120),
  notes: z.string().trim().max(1500).optional().default(""),
  website_hp: z.string().max(200).optional(),
});

export type PublicRegistrationInput = z.infer<typeof PublicRegistrationInputSchema>;

export const RegistrationUpdateSchema = z
  .object({
    id: z.string().uuid("Ungültige Anmeldungs-ID."),
    status: RegistrationStatusSchema.optional(),
    priority: TicketPrioritySchema.optional(),
    follow_up_date: z
      .union([
        z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Ungültiges Wiedervorlage-Datum."),
        z.literal(""),
        z.null(),
      ])
      .optional(),
    checklist: TicketChecklistSchema.optional(),
    notes: z.string().trim().max(2000).optional(),
    addNote: z.string().trim().min(1).max(1500).optional(),
    restore: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.status !== undefined ||
      value.priority !== undefined ||
      value.follow_up_date !== undefined ||
      value.checklist !== undefined ||
      value.notes !== undefined ||
      value.addNote !== undefined ||
      value.restore === true,
    { message: "Mindestens ein Feld muss aktualisiert werden." },
  );

export type RegistrationUpdateInput = z.infer<typeof RegistrationUpdateSchema>;
