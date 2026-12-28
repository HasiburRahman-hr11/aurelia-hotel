import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { createRoomRecord, listRooms } from "@/lib/db/repository";
import { roomMutationSchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!session.roles.includes("admin")) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  const rooms = await listRooms({ includeInactive: true });
  return NextResponse.json({ rooms });
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!session.roles.includes("admin")) {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = roomMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid room payload." },
        { status: 400 }
      );
    }

    const room = await createRoomRecord(parsed.data);
    return NextResponse.json({ room }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to create room.") },
      { status: 400 }
    );
  }
}
