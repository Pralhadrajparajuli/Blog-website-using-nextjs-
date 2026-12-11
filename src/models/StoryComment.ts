import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface StoryCommentFields {
  blog: Types.ObjectId;
  user: Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const storyCommentSchema = new Schema<StoryCommentFields>(
  {
    blog: {
      type: Schema.Types.ObjectId,
      ref: "Blog",
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

storyCommentSchema.index({ blog: 1, createdAt: -1 });

export const StoryCommentModel =
  (mongoose.models.StoryComment as Model<StoryCommentFields> | undefined) ??
  mongoose.model<StoryCommentFields>("StoryComment", storyCommentSchema);
