import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "User") {
    return NextResponse.json(
      { error: "Only User accounts can request Author access." },
      { status: 409 },
    );
  }
  if (user.authorRequestStatus === "pending") {
    return NextResponse.json(
      { error: "Your Author access request is already pending." },
      { status: 409 },
    );
  }

  await connectToDatabase();
  const account = await UserModel.findOneAndUpdate(
    {
      _id: user.id,
      role: "User",
      authorRequestStatus: { $ne: "pending" },
    },
    {
      $set: {
        authorRequestStatus: "pending",
        authorRequestedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  )
    .select("authorRequestStatus")
    .exec();

  if (!account) {
    return NextResponse.json(
      { error: "Your account changed before the request could be submitted." },
      { status: 409 },
    );
  }

  return NextResponse.json({
    authorRequestStatus: account.authorRequestStatus,
  });
}
