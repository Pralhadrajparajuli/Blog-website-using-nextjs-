import "server-only";

import { Types } from "mongoose";
import { connectToDatabase } from "./db";
import { StoryCommentModel } from "../models/StoryComment";
import { UserModel } from "../models/User";
import type { StoryCommentCursor, StoryCommentDto } from "./types";

export async function getStoryComments(
  blogId: string,
  {
    limit = 100,
    before,
  }: { limit?: number; before?: StoryCommentCursor } = {},
): Promise<StoryCommentDto[]> {
  await connectToDatabase();

  const query = StoryCommentModel.find({
    blog: new Types.ObjectId(blogId),
  });
  if (before) {
    const beforeCreatedAt = new Date(before.createdAt);
    query.or([
      { createdAt: { $lt: beforeCreatedAt } },
      {
        createdAt: beforeCreatedAt,
        _id: { $lt: new Types.ObjectId(before.id) },
      },
    ]);
  }

  const comments = await query
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .exec();
  if (comments.length === 0) {
    return [];
  }

  const users = await UserModel.find({
    _id: { $in: comments.map((comment) => comment.user) },
  })
    .select("name")
    .exec();
  const names = new Map(
    users.map((user) => [user._id.toString(), user.name]),
  );
  const result = comments.map((comment) => ({
    id: comment._id.toString(),
    userId: comment.user.toString(),
    name: names.get(comment.user.toString()) ?? "Former user",
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
  }));

  return result;
}
