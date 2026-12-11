import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getStoryComments } from "@/lib/comments";
import { connectToDatabase } from "@/lib/db";
import { BlogModel } from "@/models/Blog";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  await connectToDatabase();
  const stories = await BlogModel.find({ author: user.id })
    .select("_id")
    .sort({ updatedAt: -1 })
    .limit(100)
    .exec();
  const entries = await Promise.all(
    stories.map(async (story) => {
      const comments = await getStoryComments(story._id.toString(), {
        limit: 4,
      });
      return [story._id.toString(), comments] as const;
    }),
  );

  return NextResponse.json({
    commentsByBlog: Object.fromEntries(
      entries.map(([blogId, comments]) => [blogId, comments.slice(0, 3)]),
    ),
    hasMoreByBlog: Object.fromEntries(
      entries.map(([blogId, comments]) => [blogId, comments.length > 3]),
    ),
  });
}
