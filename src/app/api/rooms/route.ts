import { NextResponse } from "next/server";
import { listRooms } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const checkIn = searchParams.get("checkIn") || undefined;
    const checkOut = searchParams.get("checkOut") || undefined;
    const rooms = await listRooms({ checkIn, checkOut });
    return NextResponse.json({ rooms });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load rooms.") },
      { status: 500 }
    );
  }
}
