export const USER_ROLES = ["Admin", "Author", "User"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface BlogDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  authorId: string;
  readTime: string;
  description: string;
  content: string;
  image: string;
  imageAlt: string;
  status: "Draft" | "Published";
  updatedAt: string;
}

export type BlogCardDto = Pick<
  BlogDto,
  | "id"
  | "slug"
  | "title"
  | "category"
  | "author"
  | "readTime"
  | "description"
  | "image"
  | "imageAlt"
>;
