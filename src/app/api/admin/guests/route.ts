import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listGuestsSummary } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!session.roles.includes("admin")) {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    const guests = await listGuestsSummary();
    return NextResponse.json({ guests });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load guests.") },
      { status: 500 }
    );
  }
}
