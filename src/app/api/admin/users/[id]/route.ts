import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { invalidRequest, isValidObjectId, readJson } from "@/lib/http";
import { roleSchema } from "@/lib/validation";
import { BlogModel } from "@/models/Blog";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

async function getAdmin(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "You must be logged in." }, { status: 401 }) };
  }
  if (user.role !== "Admin") {
    return { user: null, response: NextResponse.json({ error: "Admin access is required." }, { status: 403 }) };
  }
  return { user, response: null };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { user: admin, response } = await getAdmin(request);
  if (response || !admin) return response;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  const parsed = roleSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  await connectToDatabase();
  const target = await UserModel.findById(id).exec();
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (target.id === admin.id && parsed.data.role !== "Admin") {
    return NextResponse.json(
      { error: "You cannot remove your own Admin role." },
      { status: 409 },
    );
  }
  if (target.role === "Admin" && parsed.data.role !== "Admin") {
    const adminCount = await UserModel.countDocuments({ role: "Admin" });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "The last Admin account cannot be demoted." },
        { status: 409 },
      );
    }
  }

  target.role = parsed.data.role;
  target.authorRequestStatus =
    parsed.data.role === "Author" ? "approved" : "none";
  if (target.authorRequestStatus === "none") {
    target.authorRequestedAt = undefined;
  }
  await target.save();
  return NextResponse.json({
    user: {
      id: target._id.toString(),
      name: target.name,
      email: target.email,
      role: target.role,
      authorRequestStatus: target.authorRequestStatus,
    },
  });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { user: admin, response } = await getAdmin(request);
  if (response || !admin) return response;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }
  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete your own account while signed in." },
      { status: 409 },
    );
  }

  await connectToDatabase();
  const target = await UserModel.findById(id).exec();
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (target.role === "Admin") {
    const adminCount = await UserModel.countDocuments({ role: "Admin" });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "The last Admin account cannot be deleted." },
        { status: 409 },
      );
    }
  }
  if (await BlogModel.exists({ author: target._id })) {
    return NextResponse.json(
      { error: "Delete or reassign this user's stories before deleting the account." },
      { status: 409 },
    );
  }

  await target.deleteOne();
  return NextResponse.json({ success: true });
}
