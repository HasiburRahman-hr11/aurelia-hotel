import { NextResponse } from "next/server";
import {
  attachStripeSessionToBooking,
  getBookingByReference,
} from "@/lib/db/repository";
import { getAppUrl, isStripeConfigured } from "@/lib/env";
import { getStripeClient } from "@/lib/stripe";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const referenceCode = String(body.reference_code || "").trim();
    if (!referenceCode) {
      return NextResponse.json(
        { error: "Booking reference code is required." },
        { status: 400 }
      );
    }

    const booking = await getBookingByReference(referenceCode);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (booking.payment_status === "paid") {
      return NextResponse.json(
        { error: "This reservation has already been paid." },
        { status: 400 }
      );
    }

    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Stripe is not configured in this environment. Set STRIPE_SECRET_KEY in .env.local to enable card checkout.",
          code: "STRIPE_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe client unavailable." },
        { status: 503 }
      );
    }

    const appUrl = getAppUrl();
    const amountCents = Math.round(booking.total_amount * 100);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: booking.guest.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: booking.currency.toLowerCase(),
            unit_amount: amountCents,
            product_data: {
              name: `AURELIA — ${booking.room_name || "Suite"} (${booking.nights} night${booking.nights > 1 ? "s" : ""})`,
              description: `Ref ${booking.reference_code} · ${booking.check_in} to ${booking.check_out} · Taxes & service charge included`,
            },
          },
        },
      ],
      metadata: {
        booking_id: booking.id,
        reference_code: booking.reference_code,
      },
      success_url: `${appUrl}/booking/confirmation/${booking.reference_code}?checkout=returned`,
      cancel_url: `${appUrl}/booking/confirmation/${booking.reference_code}?checkout=cancelled`,
    });

    await attachStripeSessionToBooking(booking.id, session.id);

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to initiate Stripe checkout.") },
      { status: 500 }
    );
  }
}
