import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin") {
    return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
  }

  await connectToDatabase();
  const users = await UserModel.find()
    .select("name email role authorRequestStatus createdAt")
    .sort({ createdAt: -1 })
    .limit(250)
    .exec();

  return NextResponse.json({
    users: users.map((account) => ({
      id: account._id.toString(),
      name: account.name,
      email: account.email,
      role: account.role,
      authorRequestStatus: account.authorRequestStatus,
      createdAt: account.createdAt.toISOString(),
    })),
  });
}
