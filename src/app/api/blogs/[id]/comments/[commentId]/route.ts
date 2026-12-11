import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { invalidRequest, isValidObjectId, readJson } from "@/lib/http";
import { commentSchema } from "@/lib/validation";
import { BlogModel } from "@/models/Blog";
import { StoryCommentModel } from "@/models/StoryComment";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string; commentId: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }

  const { id, commentId } = await params;
  if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
    return NextResponse.json({ error: "Invalid story or comment ID." }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  await connectToDatabase();
  const comment = await StoryCommentModel.findOne({
    _id: commentId,
    blog: id,
  }).exec();
  if (!comment) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }
  if (comment.user.toString() !== user.id) {
    return NextResponse.json(
      { error: "You can only edit your own comments." },
      { status: 403 },
    );
  }

  comment.text = parsed.data.text;
  await comment.save();

  return NextResponse.json({
    comment: {
      id: comment._id.toString(),
      userId: user.id,
      name: user.name,
      text: comment.text,
      createdAt: comment.createdAt.toISOString(),
    },
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext,
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }

  const { id, commentId } = await params;
  if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
    return NextResponse.json({ error: "Invalid story or comment ID." }, { status: 400 });
  }

  await connectToDatabase();
  const [story, comment] = await Promise.all([
    BlogModel.findById(id).select("author").exec(),
    StoryCommentModel.findOne({ _id: commentId, blog: id }).exec(),
  ]);
  if (!story || !comment) {
    return NextResponse.json({ error: "Story or comment not found." }, { status: 404 });
  }
  if (
    comment.user.toString() !== user.id &&
    story.author.toString() !== user.id
  ) {
    return NextResponse.json(
      { error: "Only the commenter or story author can delete this comment." },
      { status: 403 },
    );
  }

  await comment.deleteOne();
  return NextResponse.json({ success: true });
}
