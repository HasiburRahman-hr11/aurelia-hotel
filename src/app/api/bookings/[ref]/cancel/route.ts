import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { changeBookingStatus, getBookingByReference } from "@/lib/db/repository";
import { cancelRequestSchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { ref } = await context.params;
    const booking = await getBookingByReference(ref);
    if (!booking) {
      return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
    }

    const isOwner = booking.user_id === session.userId;
    const isAdmin = session.roles.includes("admin");
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (booking.status === "cancelled" || booking.status === "checked_out") {
      return NextResponse.json(
        { error: "This reservation can no longer be cancelled." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = cancelRequestSchema.safeParse(body);
    const reason = parsed.success ? parsed.data.reason : "Guest requested cancellation";

    const updated = await changeBookingStatus(
      booking.id,
      isAdmin ? "cancelled" : "cancellation_requested",
      undefined,
      reason
    );

    return NextResponse.json({ booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to request cancellation.") },
      { status: 500 }
    );
  }
}
