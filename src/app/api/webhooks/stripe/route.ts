import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { processStripeWebhookIdempotent } from "@/lib/db/repository";
import { getStripeClient } from "@/lib/stripe";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const stripe = getStripeClient();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripe || !webhookSecret) {
      return NextResponse.json(
        { error: "Stripe webhook secret is not configured." },
        { status: 503 }
      );
    }

    const signature = request.headers.get("stripe-signature");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing stripe-signature header." },
        { status: 400 }
      );
    }

    const rawBody = await request.text();
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature." },
        { status: 400 }
      );
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.booking_id;
      if (bookingId) {
        const result = await processStripeWebhookIdempotent({
          eventId: event.id,
          bookingId,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
          outcome: session.payment_status === "paid" ? "succeeded" : "failed",
        });
        return NextResponse.json({
          received: true,
          duplicate: result.duplicate,
        });
      }
    }

    if (event.type === "checkout.session.expired" || event.type === "payment_intent.payment_failed") {
      const obj = event.data.object as { metadata?: Record<string, string>; id?: string };
      const bookingId = obj.metadata?.booking_id;
      if (bookingId) {
        await processStripeWebhookIdempotent({
          eventId: event.id,
          bookingId,
          paymentIntentId: obj.id || null,
          outcome: "failed",
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Webhook processing failed.") },
      { status: 500 }
    );
  }
}
