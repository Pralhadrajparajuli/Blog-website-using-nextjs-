import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import stories from "../app/blogData";
import { connectToDatabase } from "../lib/db";
import { passwordSchema } from "../lib/validation";
import { BlogModel } from "../models/Blog";
import { UserModel } from "../models/User";

async function seed() {
  const name = process.env.ADMIN_SEED_NAME?.trim();
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  const jwtSecret = process.env.JWT_SECRET;

  if (!name || !email || !password) {
    throw new Error(
      "Set ADMIN_SEED_NAME, ADMIN_SEED_EMAIL, and ADMIN_SEED_PASSWORD in .env.local.",
    );
  }
  if (!passwordSchema.safeParse(password).success) {
    throw new Error(
      "ADMIN_SEED_PASSWORD must be at least 8 characters and no more than 72 UTF-8 bytes.",
    );
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }

  await connectToDatabase();

  let admin = await UserModel.findOne({ email }).exec();
  if (admin && admin.role !== "Admin") {
    throw new Error(
      "The seed email already belongs to a non-Admin account; no role changes were made.",
    );
  }
  if (!admin) {
    const passwordHash = await bcrypt.hash(password, 12);
    admin = await UserModel.create({
      name,
      email,
      passwordHash,
      role: "Admin",
    });
  }

  const result = await BlogModel.bulkWrite(
    stories.map((story) => ({
      updateOne: {
        filter: { slug: story.slug },
        update: {
          $setOnInsert: {
            title: story.title,
            slug: story.slug,
            category: story.category,
            excerpt: story.description,
            content: story.paragraphs.join("\n\n"),
            image: story.image,
            imageAlt: story.imageAlt,
            author: admin._id,
            status: "Published",
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );

  console.log(
    `Admin account is ready. Added ${result.upsertedCount} sample stories.`,
  );
}

async function runSeed() {
  try {
    await seed();
  } catch (error) {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch (error) {
      console.error("Could not close the MongoDB connection:", error);
      process.exitCode = 1;
    }
  }
}

void runSeed();
