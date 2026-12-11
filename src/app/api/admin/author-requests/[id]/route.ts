import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { isValidObjectId } from "@/lib/http";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin") {
    return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  await connectToDatabase();
  const account = await UserModel.findOneAndUpdate(
    {
      _id: id,
      role: "User",
      authorRequestStatus: "pending",
    },
    {
      $set: {
        role: "Author",
        authorRequestStatus: "approved",
      },
    },
    { new: true, runValidators: true },
  )
    .select("name email role authorRequestStatus")
    .exec();

  if (!account) {
    const exists = await UserModel.exists({ _id: id });
    return NextResponse.json(
      {
        error: exists
          ? "This account has no pending Author access request."
          : "User not found.",
      },
      { status: exists ? 409 : 404 },
    );
  }

  return NextResponse.json({
    user: {
      id: account._id.toString(),
      name: account.name,
      email: account.email,
      role: account.role,
      authorRequestStatus: account.authorRequestStatus,
    },
  });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin") {
    return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  await connectToDatabase();
  const account = await UserModel.findOneAndUpdate(
    {
      _id: id,
      role: "User",
      authorRequestStatus: "pending",
    },
    { $set: { authorRequestStatus: "declined" } },
    { new: true, runValidators: true },
  )
    .select("_id")
    .exec();

  if (!account) {
    const exists = await UserModel.exists({ _id: id });
    return NextResponse.json(
      {
        error: exists
          ? "This account has no pending Author access request."
          : "User not found.",
      },
      { status: exists ? 409 : 404 },
    );
  }

  return NextResponse.json({ success: true });
}
