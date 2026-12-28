import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listAllBookings } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!session.roles.includes("admin")) {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    const { searchParams } = new URL(request.url);
    const bookings = await listAllBookings({
      status: searchParams.get("status") || "all",
      search: searchParams.get("search") || "",
    });
    return NextResponse.json({ bookings });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load bookings.") },
      { status: 500 }
    );
  }
}
