import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { makeSlug, serializeBlog } from "@/lib/blogs";
import { connectToDatabase } from "@/lib/db";
import {
  duplicateKeyError,
  invalidRequest,
  isValidObjectId,
  readJson,
} from "@/lib/http";
import { blogUpdateSchema } from "@/lib/validation";
import { BlogModel } from "@/models/Blog";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin" && user.role !== "Author") {
    return NextResponse.json({ error: "You cannot edit stories." }, { status: 403 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid story ID." }, { status: 400 });
  }

  const parsed = blogUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  await connectToDatabase();
  const existing = await BlogModel.findById(id).exec();
  if (!existing) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }
  if (user.role === "Author" && existing.author.toString() !== user.id) {
    return NextResponse.json(
      { error: "Authors can only edit their own stories." },
      { status: 403 },
    );
  }

  const updates = { ...parsed.data };
  if (updates.title) {
    const slug = makeSlug(updates.title);
    if (!slug) {
      return NextResponse.json(
        { error: "The title must contain at least one letter or number." },
        { status: 400 },
      );
    }
    Object.assign(updates, { slug });
  }

  try {
    const blog = await BlogModel.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .exec();

    if (!blog) {
      return NextResponse.json({ error: "Story not found." }, { status: 404 });
    }

    const author = await UserModel.findById(blog.author).select("name").exec();
    return NextResponse.json({
      blog: serializeBlog(blog, author?.name ?? "Former user"),
    });
  } catch (error) {
    if (duplicateKeyError(error)) {
      return NextResponse.json(
        { error: "A story with this title already exists. Choose a different title." },
        { status: 409 },
      );
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin" && user.role !== "Author") {
    return NextResponse.json({ error: "You cannot delete stories." }, { status: 403 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid story ID." }, { status: 400 });
  }

  await connectToDatabase();
  const blog = await BlogModel.findById(id).exec();
  if (!blog) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }
  if (user.role === "Author" && blog.author.toString() !== user.id) {
    return NextResponse.json(
      { error: "Authors can only delete their own stories." },
      { status: 403 },
    );
  }

  await blog.deleteOne();
  return NextResponse.json({ success: true });
}
