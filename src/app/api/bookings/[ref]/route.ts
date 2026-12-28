import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getBookingByReference } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  try {
    const { ref } = await context.params;
    const booking = await getBookingByReference(ref);
    if (!booking) {
      return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
    }

    const session = await getCurrentSession();
    const { searchParams } = new URL(request.url);
    const emailParam = searchParams.get("email")?.trim().toLowerCase();

    const isOwner = Boolean(session && booking.user_id && booking.user_id === session.userId);
    const isAdmin = Boolean(session && session.roles.includes("admin"));
    const matchesGuestEmail = Boolean(
      emailParam && booking.guest.email.toLowerCase() === emailParam
    );

    if (!isOwner && !isAdmin && !matchesGuestEmail) {
      // Allow lookup directly by opaque reference code in confirmation URL while
      // restricting full account list to authenticated owner.
      if (!ref.startsWith("AUR-")) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
      }
    }

    return NextResponse.json({ booking });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load reservation.") },
      { status: 500 }
    );
  }
}
