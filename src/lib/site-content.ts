import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  DEFAULT_SITE_CONTENT,
  FaqItemSchema,
  InstructorSchema,
  LicenseClassSchema,
  SchoolInfoSchema,
  SiteBranchSchema,
  SiteContentSchema,
  TestimonialSchema,
  TheorySessionSchema,
  type SiteContent,
} from "@/lib/site-data-schema";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-server";

const SITE_CONTENT_ROW_ID = "main";
const SITE_CONTENT_CACHE_TAG = "site-content";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeSiteContent(raw: unknown): SiteContent {
  if (!isRecord(raw)) {
    return DEFAULT_SITE_CONTENT;
  }

  const schoolInfoCandidate = isRecord(raw.schoolInfo)
    ? { ...DEFAULT_SITE_CONTENT.schoolInfo, ...raw.schoolInfo }
    : DEFAULT_SITE_CONTENT.schoolInfo;
  const schoolInfoParsed = SchoolInfoSchema.safeParse(schoolInfoCandidate);

  const branchCandidate = isRecord(raw.branch)
    ? { ...DEFAULT_SITE_CONTENT.branch, ...raw.branch }
    : DEFAULT_SITE_CONTENT.branch;
  const branchParsed = SiteBranchSchema.safeParse(branchCandidate);

  const licenseClassesParsed = LicenseClassSchema.array()
    .min(1)
    .safeParse(raw.licenseClasses);

  const theoryScheduleParsed = TheorySessionSchema.array().safeParse(
    raw.theorySchedule,
  );

  const instructorCandidate = isRecord(raw.instructor)
    ? { ...DEFAULT_SITE_CONTENT.instructor, ...raw.instructor }
    : DEFAULT_SITE_CONTENT.instructor;
  const instructorParsed = InstructorSchema.safeParse(instructorCandidate);

  const testimonialsParsed = TestimonialSchema.array().safeParse(
    raw.testimonials,
  );

  const faqsParsed = FaqItemSchema.array().safeParse(raw.faqs);

  const priceDisclaimer =
    typeof raw.priceDisclaimer === "string" && raw.priceDisclaimer.trim().length > 0
      ? raw.priceDisclaimer.trim()
      : DEFAULT_SITE_CONTENT.priceDisclaimer;

  return {
    schoolInfo: schoolInfoParsed.success
      ? schoolInfoParsed.data
      : DEFAULT_SITE_CONTENT.schoolInfo,
    branch: branchParsed.success
      ? branchParsed.data
      : DEFAULT_SITE_CONTENT.branch,
    licenseClasses: licenseClassesParsed.success
      ? licenseClassesParsed.data
      : DEFAULT_SITE_CONTENT.licenseClasses,
    theorySchedule: theoryScheduleParsed.success
      ? theoryScheduleParsed.data
      : DEFAULT_SITE_CONTENT.theorySchedule,
    instructor: instructorParsed.success
      ? instructorParsed.data
      : DEFAULT_SITE_CONTENT.instructor,
    testimonials: testimonialsParsed.success
      ? testimonialsParsed.data
      : DEFAULT_SITE_CONTENT.testimonials,
    faqs: faqsParsed.success ? faqsParsed.data : DEFAULT_SITE_CONTENT.faqs,
    priceDisclaimer,
  };
}

async function fetchSiteContentFromSupabase(): Promise<SiteContent> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return DEFAULT_SITE_CONTENT;
  }

  try {
    const { data, error } = await supabase
      .from("site_content")
      .select("data")
      .eq("id", SITE_CONTENT_ROW_ID)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_SITE_CONTENT;
    }

    return mergeSiteContent(data.data);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

const getCachedSiteContent = unstable_cache(
  fetchSiteContentFromSupabase,
  ["site-content-main"],
  {
    tags: [SITE_CONTENT_CACHE_TAG],
    revalidate: 60,
  },
);

export async function getSiteContent(): Promise<SiteContent> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_SITE_CONTENT;
  }

  return getCachedSiteContent();
}

export async function saveSiteContent(
  content: SiteContent,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = SiteContentSchema.safeParse(content);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const path = firstIssue?.path.join(".") || "content";
    return {
      ok: false,
      error: `Validierungsfehler (${path}): ${firstIssue?.message ?? "Ungültige Daten."}`,
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase ist nicht konfiguriert (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY fehlen).",
    };
  }

  try {
    const { error } = await supabase.from("site_content").upsert(
      {
        id: SITE_CONTENT_ROW_ID,
        data: parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      return {
        ok: false,
        error: `Speichern in Supabase fehlgeschlagen: ${error.message}`,
      };
    }

    revalidateTag(SITE_CONTENT_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/impressum");
    revalidatePath("/datenschutz");

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unbekannter Fehler beim Speichern.";
    return { ok: false, error: message };
  }
}
