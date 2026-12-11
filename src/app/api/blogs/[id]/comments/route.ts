import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getStoryComments } from "@/lib/comments";
import { connectToDatabase } from "@/lib/db";
import { invalidRequest, isValidObjectId, readJson } from "@/lib/http";
import { commentSchema } from "@/lib/validation";
import { BlogModel } from "@/models/Blog";
import { StoryCommentModel } from "@/models/StoryComment";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid story ID." }, { status: 400 });
  }

  const beforeId = request.nextUrl.searchParams.get("beforeId");
  const beforeCreatedAt = request.nextUrl.searchParams.get("beforeCreatedAt");
  if (
    (beforeId === null) !== (beforeCreatedAt === null) ||
    (beforeId !== null && !isValidObjectId(beforeId)) ||
    (beforeCreatedAt !== null && !Number.isFinite(Date.parse(beforeCreatedAt)))
  ) {
    return NextResponse.json({ error: "Invalid comment cursor." }, { status: 400 });
  }

  await connectToDatabase();
  const story = await BlogModel.findById(id).select("status author").exec();
  if (
    !story ||
    (story.status !== "Published" &&
      user.role !== "Admin" &&
      story.author.toString() !== user.id)
  ) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }

  const loadedComments = await getStoryComments(id, {
    limit: 11,
    ...(beforeId && beforeCreatedAt
      ? { before: { id: beforeId, createdAt: beforeCreatedAt } }
      : {}),
  });
  return NextResponse.json({
    comments: loadedComments.slice(0, 10),
    hasMore: loadedComments.length > 10,
  });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in to comment." }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid story ID." }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  await connectToDatabase();
  const story = await BlogModel.findById(id).select("status").exec();
  if (!story || story.status !== "Published") {
    return NextResponse.json({ error: "Comments are available on published stories only." }, { status: 404 });
  }

  const comment = await StoryCommentModel.create({
    blog: story._id,
    user: user.id,
    text: parsed.data.text,
  });

  return NextResponse.json(
    {
      comment: {
        id: comment._id.toString(),
        userId: user.id,
        name: user.name,
        text: comment.text,
        createdAt: comment.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
