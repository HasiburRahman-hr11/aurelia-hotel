import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { updateRoomRecord } from "@/lib/db/repository";
import { roomMutationSchema } from "@/lib/validation";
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
    const parsed = roomMutationSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid room update." },
        { status: 400 }
      );
    }

    const room = await updateRoomRecord(id, parsed.data);
    return NextResponse.json({ room });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to update room.") },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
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
    const room = await updateRoomRecord(id, { is_active: false });
    return NextResponse.json({ room });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to deactivate room.") },
      { status: 400 }
    );
  }
}
