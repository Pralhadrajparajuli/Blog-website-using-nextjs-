import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  getBlogsForViewer,
  makeSlug,
  serializeBlog,
  toBlogCard,
} from "@/lib/blogs";
import { connectToDatabase } from "@/lib/db";
import { duplicateKeyError, invalidRequest, readJson } from "@/lib/http";
import { blogInputSchema } from "@/lib/validation";
import { BlogModel } from "@/models/Blog";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (request.nextUrl.searchParams.get("mine") === "true") {
    if (!user) {
      return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
    }

    await connectToDatabase();
    const stories = await BlogModel.find({ author: user.id })
      .sort({ updatedAt: -1 })
      .limit(100)
      .exec();
    return NextResponse.json({
      blogs: stories.map((story) => serializeBlog(story, user.name)),
    });
  }

  const blogs = await getBlogsForViewer(user);
  if (user?.role === "Admin" || user?.role === "Author") {
    return NextResponse.json({ blogs });
  }
  return NextResponse.json({ blogs: blogs.map(toBlogCard) });
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  }
  if (user.role !== "Admin" && user.role !== "Author") {
    return NextResponse.json(
      { error: "Only Authors and Admins can create stories." },
      { status: 403 },
    );
  }

  const parsed = blogInputSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  const slug = makeSlug(parsed.data.title);
  if (!slug) {
    return NextResponse.json(
      { error: "The title must contain at least one letter or number." },
      { status: 400 },
    );
  }

  await connectToDatabase();
  try {
    const blog = await BlogModel.create({
      ...parsed.data,
      slug,
      author: user.id,
    });
    return NextResponse.json(
      { blog: serializeBlog(blog, user.name) },
      { status: 201 },
    );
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
