import mongoose, { Schema, Types, type Model } from "mongoose";

export type BlogStatus = "Draft" | "Published";

export interface BlogFields {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  image: string;
  imageAlt: string;
  author: Types.ObjectId;
  status: BlogStatus;
  createdAt: Date;
  updatedAt: Date;
}

const blogSchema = new Schema<BlogFields>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    excerpt: { type: String, required: true, trim: true, maxlength: 300 },
    content: { type: String, required: true, maxlength: 40000 },
    image: { type: String, required: true, maxlength: 2048 },
    imageAlt: { type: String, required: true, trim: true, maxlength: 200 },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Published"],
      default: "Draft",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

blogSchema.index({ status: 1, updatedAt: -1 });

export const BlogModel =
  (mongoose.models.Blog as Model<BlogFields> | undefined) ??
  mongoose.model<BlogFields>("Blog", blogSchema);
