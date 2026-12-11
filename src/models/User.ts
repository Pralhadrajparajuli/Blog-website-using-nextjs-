import mongoose, { Schema, type Model } from "mongoose";
import { USER_ROLES, type UserRole } from "../lib/types";

export type AuthorRequestStatus = "none" | "pending" | "approved" | "declined";

export interface UserFields {
  name: string;
  email: string;
  passwordHash?: string;
  googleId?: string;
  role: UserRole;
  authorRequestStatus: AuthorRequestStatus;
  authorRequestedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserFields>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true, select: false },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "User",
      required: true,
    },
    authorRequestStatus: {
      type: String,
      enum: ["none", "pending", "approved", "declined"],
      default: "none",
      required: true,
    },
    authorRequestedAt: { type: Date },
  },
  { timestamps: true },
);

const cachedUserModel = mongoose.models.User as Model<UserFields> | undefined;
const cachedRequestStatusEnum = cachedUserModel?.schema.path(
  "authorRequestStatus",
).options.enum;
if (
  cachedUserModel &&
  (!Array.isArray(cachedRequestStatusEnum) ||
    !cachedRequestStatusEnum.includes("declined"))
) {
  mongoose.deleteModel("User");
}

export const UserModel =
  (mongoose.models.User as Model<UserFields> | undefined) ??
  mongoose.model<UserFields>("User", userSchema);
