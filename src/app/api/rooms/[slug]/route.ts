import { NextResponse } from "next/server";
import { getRoomBySlugOrId } from "@/lib/db/repository";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const room = await getRoomBySlugOrId(slug);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }
    return NextResponse.json({ room });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to load room details.") },
      { status: 500 }
    );
  }
}
