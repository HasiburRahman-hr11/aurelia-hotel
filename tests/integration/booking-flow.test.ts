import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  createAtomicBooking,
  listRooms,
  processStripeWebhookIdempotent,
} from "@/lib/db/repository";

const DB_FILE = path.join(process.cwd(), ".aurelia-local-db.json");

describe("Atomic Booking & Webhook Idempotency Integration", () => {
  it("prevents double-booking beyond room inventory", async () => {
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);

    const rooms = await listRooms();
    const presidential = rooms.find((r) => r.slug === "presidential-suite");
    expect(presidential).toBeDefined();
    if (!presidential) return;

    const futureIn = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
    const futureOut = new Date(Date.now() + 43 * 86400000).toISOString().slice(0, 10);

    // Presidential inventory is 2 — book 2 rooms
    const first = await createAtomicBooking({
      room_id: presidential.id,
      user_id: null,
      check_in: futureIn,
      check_out: futureOut,
      adults: 2,
      children: 0,
      rooms_count: 2,
      service_ids: [],
      payment_method: "pay_at_hotel",
      guest: {
        full_name: "Test Guest One",
        email: "one@example.com",
        phone: "+41 44 555 0101",
        country: "Switzerland",
      },
    });
    expect(first.status).toBe("confirmed");

    // Third overlapping room must fail atomically
    await expect(
      createAtomicBooking({
        room_id: presidential.id,
        user_id: null,
        check_in: futureIn,
        check_out: futureOut,
        adults: 2,
        children: 0,
        rooms_count: 1,
        service_ids: [],
        payment_method: "pay_at_hotel",
        guest: {
          full_name: "Test Guest Two",
          email: "two@example.com",
          phone: "+41 44 555 0102",
          country: "Switzerland",
        },
      })
    ).rejects.toThrow(/remaining/);
  });

  it("handles Stripe webhooks idempotently", async () => {
    const rooms = await listRooms();
    const deluxe = rooms[0];
    const futureIn = new Date(Date.now() + 50 * 86400000).toISOString().slice(0, 10);
    const futureOut = new Date(Date.now() + 52 * 86400000).toISOString().slice(0, 10);

    const booking = await createAtomicBooking({
      room_id: deluxe.id,
      user_id: null,
      check_in: futureIn,
      check_out: futureOut,
      adults: 2,
      children: 0,
      rooms_count: 1,
      service_ids: [],
      payment_method: "stripe",
      guest: {
        full_name: "Stripe Tester",
        email: "stripe@example.com",
        phone: "+41 44 555 0103",
        country: "Switzerland",
      },
    });
    expect(booking.status).toBe("pending_payment");

    const eventId = `evt_test_${Date.now()}`;
    const first = await processStripeWebhookIdempotent({
      eventId,
      bookingId: booking.id,
      paymentIntentId: "pi_test_123",
      outcome: "succeeded",
    });
    expect(first.duplicate).toBe(false);
    expect(first.booking?.payment_status).toBe("paid");
    expect(first.booking?.status).toBe("confirmed");

    const second = await processStripeWebhookIdempotent({
      eventId,
      bookingId: booking.id,
      paymentIntentId: "pi_test_123",
      outcome: "succeeded",
    });
    expect(second.duplicate).toBe(true);

    // Clean up test local DB artifact
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
  });
});
