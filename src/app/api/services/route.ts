import { NextResponse } from "next/server";
import { listHotelServices } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  try {
    const services = await listHotelServices();
    return NextResponse.json({ services });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load hotel services.") },
      { status: 500 }
    );
  }
}
