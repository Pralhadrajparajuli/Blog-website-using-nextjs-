import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  assertJwtSecretConfigured,
  createAuthToken,
  setSessionCookie,
} from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { invalidRequest, readJson } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  assertJwtSecretConfigured();
  await connectToDatabase();
  const user = await UserModel.findOne({ email: parsed.data.email })
    .select("+passwordHash")
    .exec();

  if (
    !user?.passwordHash ||
    !(await bcrypt.compare(parsed.data.password, user.passwordHash))
  ) {
    return NextResponse.json(
      { error: "The email or password is incorrect." },
      { status: 401 },
    );
  }

  const token = await createAuthToken(user._id.toString());
  const response = NextResponse.json({
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      authorRequestStatus: user.authorRequestStatus,
    },
  });
  setSessionCookie(response, token);
  return response;
}
