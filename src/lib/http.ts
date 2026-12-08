import { NextResponse } from "next/server";
import type { ZodIssue } from "zod";

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

export function invalidRequest(issues: ZodIssue[]) {
  return NextResponse.json(
    { error: issues[0]?.message ?? "The request is invalid." },
    { status: 400 },
  );
}

export function duplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function isValidObjectId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}
