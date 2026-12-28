import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { changeBookingStatus } from "@/lib/db/repository";
import { updateBookingStatusSchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!session.roles.includes("admin")) {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateBookingStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }

    const updated = await changeBookingStatus(
      id,
      parsed.data.status,
      parsed.data.payment_status,
      parsed.data.cancellation_reason
    );
    if (!updated) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    return NextResponse.json({ booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to update booking.") },
      { status: 500 }
    );
  }
}
