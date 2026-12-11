import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { invalidRequest, readJson } from "@/lib/http";
import { profileSchema } from "@/lib/validation";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  return NextResponse.json({ user });
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }

  const parsed = profileSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  await connectToDatabase();
  const updatedUser = await UserModel.findByIdAndUpdate(
    user.id,
    { name: parsed.data.name },
    { new: true, runValidators: true },
  )
    .select("name email role authorRequestStatus")
    .exec();

  if (!updatedUser) {
    return NextResponse.json({ error: "This account no longer exists." }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: updatedUser._id.toString(),
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      authorRequestStatus: updatedUser.authorRequestStatus,
    },
  });
}
