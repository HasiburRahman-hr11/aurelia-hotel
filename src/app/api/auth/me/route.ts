import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getUserProfileById,
  updateUserProfileById,
} from "@/lib/db/repository";
import { profileUpdateSchema } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const user = await getUserProfileById(session.userId);
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details." },
        { status: 400 }
      );
    }
    const updated = await updateUserProfileById(session.userId, parsed.data);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Failed to update profile.") },
      { status: 500 }
    );
  }
}
