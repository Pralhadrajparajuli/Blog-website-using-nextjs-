import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "./db";
import { UserModel } from "../models/User";
import type { AuthenticatedUser } from "./types";

export const SESSION_COOKIE = "insight_hub_session";
export const SESSION_MAX_AGE = 60 * 60 * 24;

function getJwtKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }

  return new TextEncoder().encode(secret);
}

export function assertJwtSecretConfigured() {
  getJwtKey();
}

export async function createAuthToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(getJwtKey());
}

async function getTokenSubject(token: string) {
  const key = getJwtKey();

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

async function getUserFromToken(
  token: string | undefined,
): Promise<AuthenticatedUser | null> {
  if (!token) {
    return null;
  }

  const userId = await getTokenSubject(token);
  if (!userId) {
    return null;
  }

  await connectToDatabase();
  const user = await UserModel.findById(userId)
    .select("name email role authorRequestStatus")
    .exec();
  if (!user) {
    return null;
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    authorRequestStatus: user.authorRequestStatus,
  };
}

export function getAuthenticatedUser(request: NextRequest) {
  return getUserFromToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  return getUserFromToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
