import { NextResponse } from "next/server";
import { listHotelServices, listRooms } from "@/lib/db/repository";
import {
  calculateBookingPricing,
  validateGuestCapacity,
  validateStayDates,
} from "@/lib/pricing";
import { availabilityQuerySchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = availabilityQuerySchema.safeParse({
      checkIn: searchParams.get("checkIn"),
      checkOut: searchParams.get("checkOut"),
      adults: searchParams.get("adults") ?? 2,
      children: searchParams.get("children") ?? 0,
      roomsCount: searchParams.get("roomsCount") ?? 1,
      roomId: searchParams.get("roomId") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid query parameters." },
        { status: 400 }
      );
    }

    const { checkIn, checkOut, adults, children, roomsCount, roomId } = parsed.data;
    const dateCheck = validateStayDates(checkIn, checkOut);
    if (!dateCheck.valid) {
      return NextResponse.json({ error: dateCheck.error }, { status: 400 });
    }

    const [rooms, services] = await Promise.all([
      listRooms({ checkIn, checkOut }),
      listHotelServices(),
    ]);

    const filtered = roomId
      ? rooms.filter((r) => r.id === roomId || r.slug === roomId)
      : rooms;

    const results = filtered.map((room) => {
      const capCheck = validateGuestCapacity(room, adults, children, roomsCount);
      const availableCount = room.available_count ?? 0;
      const pricing = calculateBookingPricing({
        roomRate: room.price_per_night,
        nights: dateCheck.nights,
        roomsCount,
        adults,
        children,
        selectedServices: [],
      });

      return {
        room,
        available_count: availableCount,
        is_available: availableCount >= roomsCount && capCheck.valid,
        unavailable_reason: !capCheck.valid
          ? capCheck.error
          : availableCount < roomsCount
            ? `Only ${availableCount} left for selected dates.`
            : null,
        pricing,
      };
    });

    return NextResponse.json({
      nights: dateCheck.nights,
      rooms: results,
      services,
    });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to check availability.") },
      { status: 500 }
    );
  }
}
