import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/admin-auth";
import { PublicRegistrationInputSchema } from "@/lib/site-data-schema";
import { getSupabaseAdmin } from "@/lib/supabase-server";

const MAX_PUBLIC_SUBMISSIONS = 10;
const PUBLIC_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface PublicRateLimitEntry {
  count: number;
  resetAt: number;
}

const publicRateLimitStore = new Map<string, PublicRateLimitEntry>();

function checkPublicRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  if (publicRateLimitStore.size > 500) {
    for (const [key, value] of publicRateLimitStore.entries()) {
      if (value.resetAt <= now) {
        publicRateLimitStore.delete(key);
      }
    }
  }

  const entry = publicRateLimitStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    publicRateLimitStore.set(ip, {
      count: 1,
      resetAt: now + PUBLIC_RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= MAX_PUBLIC_SUBMISSIONS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function generateBookingRef(): string {
  const year = new Date().getFullYear();
  const digits = crypto.randomInt(1000, 10000);
  return `ROHDE-${year}-${digits}`;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkPublicRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Zu viele Anfragen in kurzer Zeit. Bitte versuche es in ein paar Minuten erneut oder ruf uns direkt an.",
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfrage." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = PublicRegistrationInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Bitte überprüfe deine Angaben in der Voranmeldung.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const data = parsed.data;

  // Honeypot trap: silently accept bot submissions without persisting
  if (data.website_hp && data.website_hp.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        bookingRef: generateBookingRef(),
        persisted: false,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  }

  const supabase = getSupabaseAdmin();
  let bookingRef = generateBookingRef();

  if (!supabase) {
    return NextResponse.json(
      {
        ok: true,
        bookingRef,
        persisted: false,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  }

  const payload = {
    booking_ref: bookingRef,
    status: "neu" as const,
    license_class_id: data.licenseClassId,
    license_class_label: data.licenseClassLabel,
    holiday_course: data.holidayCourse,
    first_name: data.firstName,
    last_name: data.lastName,
    birth_date: data.birthDate,
    email: data.email,
    phone: data.phone,
    start_month: data.startMonth,
    notes: data.notes,
  };

  let { error } = await supabase.from("registrations").insert(payload);

  // Retry once on rare booking_ref unique collision (Postgres code 23505)
  if (error && error.code === "23505") {
    bookingRef = generateBookingRef();
    const retry = await supabase
      .from("registrations")
      .insert({ ...payload, booking_ref: bookingRef });
    error = retry.error;
  }

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Deine Voranmeldung konnte gerade nicht gespeichert werden. Bitte ruf uns direkt an oder versuche es gleich noch einmal.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      bookingRef,
      persisted: true,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
