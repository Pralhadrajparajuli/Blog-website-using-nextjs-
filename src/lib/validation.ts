import { z } from "zod";
import { USER_ROLES } from "./types";

export const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((email) => email.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8)
  .max(72)
  .refine((password) => new TextEncoder().encode(password).length <= 72, {
    message: "Password must not exceed 72 UTF-8 bytes.",
  });

export const signupSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: passwordSchema,
  })
  .strict()
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const profileSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
  })
  .strict();

export const commentSchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
  })
  .strict();

const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .max(2048)
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "Image URL must use HTTP or HTTPS.",
  });

export const blogInputSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    category: z.string().trim().min(2).max(40),
    excerpt: z.string().trim().min(10).max(300),
    content: z.string().trim().min(40).max(40000),
    image: httpUrlSchema,
    imageAlt: z.string().trim().min(5).max(200),
    status: z.enum(["Draft", "Published"]),
  })
  .strict();

export const blogUpdateSchema = blogInputSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: "Provide at least one field to update.",
  });

export const roleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict();

export const contactSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    subject: z
      .string()
      .trim()
      .min(3)
      .max(120)
      .refine((subject) => !/[\r\n]/.test(subject), {
        message: "Subject must be a single line.",
      }),
    message: z.string().trim().min(10).max(5000),
  })
  .strict();
