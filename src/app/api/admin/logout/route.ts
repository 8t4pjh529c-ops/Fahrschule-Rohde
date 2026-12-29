import { NextResponse } from "next/server";
import { clearAdminSessionCookie, isSameOriginRequest } from "@/lib/admin-auth";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Ungültige Anfragequelle." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  await clearAdminSessionCookie();
  return NextResponse.json(
    { ok: true, authenticated: false },
    { headers: NO_STORE_HEADERS },
  );
}
