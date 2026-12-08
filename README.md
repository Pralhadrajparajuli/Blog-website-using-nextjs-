# The Insight Hub

A full-stack editorial blog built with Next.js, TypeScript, MongoDB, and Mongoose. Next.js Route Handlers provide the backend; there is no separate Express server.

## Requirements

- Node.js 20.6 or newer
- npm
- A MongoDB instance, local or hosted

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local`. Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a random value of at least 32 characters. Set a name, email, and Admin password of at least 8 characters (maximum 72 UTF-8 bytes).

3. Create the first Admin and insert the starter stories:

   ```bash
   npm run seed
   ```

   The seed is safe to rerun: an existing Admin account is not overwritten, and sample stories are inserted only when their slugs do not already exist. A seed email belonging to a non-Admin account is rejected rather than promoted.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Roles

- **Admin** can manage every story and user, and can assign the Admin, Author, or User role.
- **Author** can create, edit, publish, and delete their own stories.
- **User** can read published stories and update their profile.

Public registration always creates a `User`; role selection is never accepted from a signup request. The first Admin is provisioned only by the seed script.

## Authentication and API

Passwords are hashed with bcrypt. Sessions use signed JWTs in HttpOnly, SameSite=Lax cookies. Each request loads the current role from MongoDB, so role changes and deleted accounts take effect immediately. Request bodies are validated with Zod, and mutations enforce role and story ownership checks on the server.

Main endpoints:

- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET/PATCH /api/auth/me`
- `GET/POST /api/blogs`, `PATCH/DELETE /api/blogs/:id`
- `GET /api/admin/users`, `PATCH/DELETE /api/admin/users/:id` (Admin only)

Set `MONGODB_URI` and `JWT_SECRET` in `.env.local` before using the site. MongoDB-backed pages and APIs intentionally report configuration or database errors instead of falling back to demo content.
