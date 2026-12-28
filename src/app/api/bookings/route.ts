import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  createAtomicBooking,
  listBookingsForUser,
} from "@/lib/db/repository";
import { isStripeConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createBookingSchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const bookings = await listBookingsForUser(session.userId);
    return NextResponse.json({ bookings });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to fetch reservations.") },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`booking:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many booking attempts. Please wait a moment and try again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid booking details.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    if (parsed.data.payment_method === "stripe" && !isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Stripe test keys are not configured in this environment. Please choose Pay at Hotel or add STRIPE_SECRET_KEY to .env.local.",
          code: "STRIPE_NOT_CONFIGURED",
        },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();

    const booking = await createAtomicBooking({
      ...parsed.data,
      user_id: session?.userId ?? null,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    const message = safeErrorMessage(err, "Unable to complete reservation.");
    const status =
      message.includes("remaining") ||
      message.includes("accommodates") ||
      message.includes("Check-") ||
      message.includes("no longer available")
        ? 409
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
