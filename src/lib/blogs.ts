import "server-only";

import { Types, type HydratedDocument } from "mongoose";
import { BlogModel, type BlogFields } from "../models/Blog";
import { UserModel } from "../models/User";
import { connectToDatabase } from "./db";
import type { AuthenticatedUser, BlogDto } from "./types";

export function makeSlug(title: string) {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function estimateReadTime(content: string) {
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
}

export function serializeBlog(
  blog: HydratedDocument<BlogFields>,
  author: string,
): BlogDto {
  return {
    id: blog._id.toString(),
    slug: blog.slug,
    title: blog.title,
    category: blog.category,
    author,
    authorId: blog.author.toString(),
    readTime: estimateReadTime(blog.content),
    description: blog.excerpt,
    content: blog.content,
    image: blog.image,
    imageAlt: blog.imageAlt,
    status: blog.status,
    updatedAt: blog.updatedAt.toISOString(),
  };
}

export function toBlogCard(blog: BlogDto) {
  return {
    id: blog.id,
    slug: blog.slug,
    title: blog.title,
    category: blog.category,
    author: blog.author,
    readTime: blog.readTime,
    description: blog.description,
    image: blog.image,
    imageAlt: blog.imageAlt,
  };
}

export async function getBlogsForViewer(user: AuthenticatedUser | null) {
  await connectToDatabase();

  const query = BlogModel.find();
  if (user?.role === "Author") {
    query.where("author").equals(new Types.ObjectId(user.id));
  } else if (user?.role !== "Admin") {
    query.where("status").equals("Published");
  }

  const posts = await query.sort({ updatedAt: -1 }).limit(100).exec();
  const authors = await UserModel.find({
    _id: { $in: posts.map((post) => post.author) },
  })
    .select("name")
    .exec();
  const authorNames = new Map(
    authors.map((author) => [author._id.toString(), author.name]),
  );

  return posts.map((post) =>
    serializeBlog(post, authorNames.get(post.author.toString()) ?? "Former user"),
  );
}

export async function getBlogBySlug(
  slug: string,
  user: AuthenticatedUser | null,
) {
  await connectToDatabase();

  const post = await BlogModel.findOne({ slug }).exec();

  const authorCanViewDraft =
    (user?.role === "Author" || user?.role === "User") &&
    post?.author.toString() === user.id;
  if (
    !post ||
    (post.status !== "Published" &&
      user?.role !== "Admin" &&
      !authorCanViewDraft)
  ) {
    return null;
  }

  const author = await UserModel.findById(post.author).select("name").exec();
  return serializeBlog(post, author?.name ?? "Former user");
}
