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

   To enable Google sign-in, create an OAuth 2.0 web client in Google Cloud, add its client ID and secret to `.env.local`, and register the exact value of `GOOGLE_REDIRECT_URI` as an authorized redirect URI. For local development, use `http://localhost:3000/api/oauth/google/callback`; deployments must use HTTPS. The backend routes are `GET /api/oauth/google/start` (optional `?next=/blogs/story-slug`) and `GET /api/oauth/google/callback`. Google accounts with an email already used by another account are not automatically linked.

   To enable the contact form, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASSWORD` for your mail provider, plus `CONTACT_TO_EMAIL` for the inbox that receives messages. `SMTP_FROM_EMAIL` is optional and defaults to `SMTP_USER`. For Gmail, use an App Password rather than your regular account password.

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

- **Admin** can create stories, delete any story, manage every user, and assign the Admin, Author, or User role.
- **Author** can create, edit, publish, and delete their own stories.
- **User** can read published stories, update their profile, and edit or delete stories they created while an Author. Users cannot create new stories unless an Admin restores their Author role.

Public registration always creates a `User`; role selection is never accepted from a signup request. Users can request Author access from their dashboard, and an Admin can approve or decline each request. Users may contact the Admin through the Contact page or submit another request after a decline. The first Admin is provisioned only by the seed script.

Signed-in readers can comment on published stories. Commenters can edit or delete their own comments, and the story’s Author can delete comments on that story. Story pages and the Author dashboard show the latest three comments first; older comments can be expanded, loaded, and collapsed again.

## Authentication and API

Passwords are hashed with bcrypt. Sessions use signed JWTs in HttpOnly, SameSite=Lax cookies. Each request loads the current role from MongoDB, so role changes and deleted accounts take effect immediately. Request bodies are validated with Zod, and mutations enforce role and story ownership checks on the server.

Main endpoints:

- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/oauth/google/start`, `GET /api/oauth/google/callback`
- `GET/PATCH /api/auth/me`
- `POST /api/contact`
- `GET/POST /api/blogs`, `PATCH/DELETE /api/blogs/:id`
- `GET /api/admin/users`, `PATCH/DELETE /api/admin/users/:id` (Admin only)

Set `MONGODB_URI` and `JWT_SECRET` in `.env.local` before using the site. MongoDB-backed pages and APIs intentionally report configuration or database errors instead of falling back to demo content.
