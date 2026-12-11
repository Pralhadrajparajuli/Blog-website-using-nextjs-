import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import {
  assertJwtSecretConfigured,
  createAuthToken,
  setSessionCookie,
} from "@/lib/auth";
import { duplicateKeyError, invalidRequest, readJson } from "@/lib/http";
import { signupSchema } from "@/lib/validation";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = signupSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  assertJwtSecretConfigured();
  await connectToDatabase();

  let user;
  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    user = await UserModel.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "User",
    });
  } catch (error) {
    if (duplicateKeyError(error)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    throw error;
  }

  const token = await createAuthToken(user._id.toString());
  const response = NextResponse.json(
    {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        authorRequestStatus: user.authorRequestStatus,
      },
    },
    { status: 201 },
  );
  setSessionCookie(response, token);
  return response;
}
