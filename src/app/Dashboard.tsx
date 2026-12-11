"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type {
  AuthenticatedUser,
  BlogDto,
  StoryCommentDto,
  UserRole,
} from "@/lib/types";

interface ManagedUser extends AuthenticatedUser {
  createdAt: string;
}

interface AuthorAccessRequest {
  id: string;
  name: string;
  email: string;
  requestedAt: string | null;
}

interface BlogFormValues {
  title: string;
  category: string;
  excerpt: string;
  content: string;
  image: string;
  imageAlt: string;
  status: "Draft" | "Published";
}

const emptyBlog: BlogFormValues = {
  title: "",
  category: "",
  excerpt: "",
  content: "",
  image: "",
  imageAlt: "",
  status: "Draft",
};

function isBlogStatus(value: string): value is BlogFormValues["status"] {
  return value === "Draft" || value === "Published";
}

function isUserRole(value: string): value is UserRole {
  return value === "Admin" || value === "Author" || value === "User";
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "The request could not be completed.";
    throw new Error(message);
  }

  return result as T;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [blogs, setBlogs] = useState<BlogDto[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [authorRequests, setAuthorRequests] = useState<AuthorAccessRequest[]>([]);
  const [commentsByBlog, setCommentsByBlog] = useState<
    Record<string, StoryCommentDto[]>
  >({});
  const [commentsHasMoreByBlog, setCommentsHasMoreByBlog] = useState<
    Record<string, boolean>
  >({});
  const [expandedCommentsByBlog, setExpandedCommentsByBlog] = useState<
    Record<string, boolean>
  >({});
  const [loadingMoreCommentsFor, setLoadingMoreCommentsFor] = useState<
    string | null
  >(null);
  const [profileName, setProfileName] = useState("");
  const [blogValues, setBlogValues] = useState<BlogFormValues>(emptyBlog);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const session = await requestJson<{ user: AuthenticatedUser | null }>(
          "/api/auth/me",
        );
        if (!session.user) {
          router.replace("/login");
          return;
        }

        const blogsUrl =
          session.user.role === "User" ? "/api/blogs?mine=true" : "/api/blogs";
        const blogResult = await requestJson<{ blogs: BlogDto[] }>(blogsUrl);
        let adminUsers: ManagedUser[] = [];
        let pendingRequests: AuthorAccessRequest[] = [];
        let storyComments: Record<string, StoryCommentDto[]> = {};
        let storyCommentsHasMore: Record<string, boolean> = {};
        if (session.user.role === "Admin") {
          const [userResult, requestResult] = await Promise.all([
            requestJson<{ users: ManagedUser[] }>("/api/admin/users"),
            requestJson<{ requests: AuthorAccessRequest[] }>(
              "/api/admin/author-requests",
            ),
          ]);
          adminUsers = userResult.users;
          pendingRequests = requestResult.requests;
        }
        const commentsResult = await requestJson<{
          commentsByBlog: Record<string, StoryCommentDto[]>;
          hasMoreByBlog: Record<string, boolean>;
        }>("/api/author/comments");
        storyComments = commentsResult.commentsByBlog;
        storyCommentsHasMore = commentsResult.hasMoreByBlog;

        if (active) {
          setUser(session.user);
          setProfileName(session.user.name);
          setBlogs(blogResult.blogs);
          setUsers(adminUsers);
          setAuthorRequests(pendingRequests);
          setCommentsByBlog(storyComments);
          setCommentsHasMoreByBlog(storyCommentsHasMore);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load your dashboard.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    let active = true;

    async function refreshSessionUser() {
      if (document.visibilityState !== "visible") return;

      try {
        const result = await requestJson<{ user: AuthenticatedUser | null }>(
          "/api/auth/me",
        );
        if (!result.user) {
          router.replace("/login");
          return;
        }
        if (active) setUser(result.user);
      } catch (refreshError) {
        if (active) {
          setError(
            refreshError instanceof Error
              ? refreshError.message
              : "Unable to refresh your account status.",
          );
        }
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshSessionUser();
    }, 10_000);
    window.addEventListener("focus", refreshSessionUser);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshSessionUser);
    };
  }, [router]);

  async function refreshBlogs() {
    const blogsUrl =
      user?.role === "User" ? "/api/blogs?mine=true" : "/api/blogs";
    const result = await requestJson<{ blogs: BlogDto[] }>(blogsUrl);
    setBlogs(result.blogs);
  }

  async function refreshUsers() {
    const result = await requestJson<{ users: ManagedUser[] }>(
      "/api/admin/users",
    );
    setUsers(result.users);
  }

  async function requestAuthorAccess() {
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{
        authorRequestStatus: AuthenticatedUser["authorRequestStatus"];
      }>("/api/auth/author-request", { method: "POST" });
      setUser((current) =>
        current ? { ...current, authorRequestStatus: result.authorRequestStatus } : current,
      );
      setNotice("Your Author access request was sent to the Admin.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to request Author access.",
      );
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ user: AuthenticatedUser }>(
        "/api/auth/me",
        {
          method: "PATCH",
          body: JSON.stringify({ name: profileName }),
        },
      );
      setUser(result.user);
      setProfileName(result.user.name);
      setNotice("Your profile has been updated.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save profile.",
      );
    }
  }

  async function saveBlog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson<{ blog: BlogDto }>(
        editingId ? `/api/blogs/${editingId}` : "/api/blogs",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(blogValues),
        },
      );
      await refreshBlogs();
      setBlogValues(emptyBlog);
      setEditingId(null);
      setNotice(editingId ? "Story updated." : "Story created.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save story.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function editBlog(blog: BlogDto) {
    setEditingId(blog.id);
    setBlogValues({
      title: blog.title,
      category: blog.category,
      excerpt: blog.description,
      content: blog.content,
      image: blog.image,
      imageAlt: blog.imageAlt,
      status: blog.status,
    });
    setNotice("");
    setError("");
  }

  async function deleteBlog(blog: BlogDto) {
    setError("");
    setNotice("");
    try {
      await requestJson<{ success: boolean }>(`/api/blogs/${blog.id}`, {
        method: "DELETE",
      });
      await refreshBlogs();
      setNotice(`“${blog.title}” was deleted.`);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete story.",
      );
    }
  }

  async function changeRole(userId: string, role: UserRole) {
    setError("");
    setNotice("");
    try {
      await requestJson(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await refreshUsers();
      setNotice("User role updated.");
    } catch (roleError) {
      setError(
        roleError instanceof Error ? roleError.message : "Unable to update role.",
      );
    }
  }

  async function approveAuthorRequest(requestId: string) {
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{
        user: Pick<
          AuthenticatedUser,
          "id" | "name" | "email" | "role" | "authorRequestStatus"
        >;
      }>(`/api/admin/author-requests/${requestId}`, {
        method: "PATCH",
      });
      setUsers((current) =>
        current.map((account) =>
          account.id === result.user.id
            ? { ...account, ...result.user }
            : account,
        ),
      );
      setAuthorRequests((current) =>
        current.filter((request) => request.id !== requestId),
      );
      setNotice("Author access approved.");
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "Unable to approve Author access.",
      );
    }
  }

  async function declineAuthorRequest(requestId: string) {
    setError("");
    setNotice("");
    try {
      await requestJson<{ success: boolean }>(
        `/api/admin/author-requests/${requestId}`,
        { method: "DELETE" },
      );
      setAuthorRequests((current) =>
        current.filter((request) => request.id !== requestId),
      );
      setUsers((current) =>
        current.map((account) =>
          account.id === requestId
            ? { ...account, authorRequestStatus: "declined" }
            : account,
        ),
      );
      setNotice("Author access request declined.");
    } catch (declineError) {
      setError(
        declineError instanceof Error
          ? declineError.message
          : "Unable to decline Author access.",
      );
    }
  }

  async function loadMoreStoryComments(blogId: string) {
    const lastComment = commentsByBlog[blogId]?.at(-1);
    if (!lastComment) return;

    setError("");
    setLoadingMoreCommentsFor(blogId);
    try {
      const query = new URLSearchParams({
        beforeId: lastComment.id,
        beforeCreatedAt: lastComment.createdAt,
      });
      const result = await requestJson<{
        comments: StoryCommentDto[];
        hasMore: boolean;
      }>(`/api/blogs/${blogId}/comments?${query.toString()}`);
      setCommentsByBlog((current) => ({
        ...current,
        [blogId]: [...(current[blogId] ?? []), ...result.comments],
      }));
      setCommentsHasMoreByBlog((current) => ({
        ...current,
        [blogId]: result.hasMore,
      }));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load more comments.",
      );
    } finally {
      setLoadingMoreCommentsFor(null);
    }
  }

  async function toggleStoryComments(blogId: string) {
    const isExpanded = expandedCommentsByBlog[blogId] ?? false;
    setExpandedCommentsByBlog((current) => ({
      ...current,
      [blogId]: !isExpanded,
    }));

    if (
      !isExpanded &&
      (commentsByBlog[blogId] ?? []).length <= 3 &&
      commentsHasMoreByBlog[blogId]
    ) {
      await loadMoreStoryComments(blogId);
    }
  }

  async function deleteStoryComment(
    blogId: string,
    comment: StoryCommentDto,
  ) {
    if (!window.confirm("Delete this comment?")) return;

    setError("");
    setNotice("");
    try {
      await requestJson<{ success: boolean }>(
        `/api/blogs/${blogId}/comments/${comment.id}`,
        { method: "DELETE" },
      );
      setCommentsByBlog((current) => ({
        ...current,
        [blogId]: (current[blogId] ?? []).filter(
          (entry) => entry.id !== comment.id,
        ),
      }));
      setNotice("Comment deleted.");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this comment.",
      );
    }
  }

  async function deleteUser(account: ManagedUser) {
    setError("");
    setNotice("");
    try {
      await requestJson(`/api/admin/users/${account.id}`, {
        method: "DELETE",
      });
      await refreshUsers();
      setNotice(`${account.name} was removed.`);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete user.",
      );
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto min-h-[calc(100vh_-_82px)] w-[min(1000px,_calc(100%_-_40px))] py-16">
        <p className="text-sm text-muted" role="status">Loading your dashboard...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto min-h-[calc(100vh_-_82px)] w-[min(1000px,_calc(100%_-_40px))] py-16">
        <p className="text-sm text-orange" role="alert">
          {error || "Your account could not be loaded."}
        </p>
      </main>
    );
  }

  const canCreateBlogs = user.role === "Admin" || user.role === "Author";
  const canManageBlogs = canCreateBlogs || blogs.length > 0;

  return (
    <main className="mx-auto min-h-[calc(100vh_-_82px)] w-[min(1000px,_calc(100%_-_40px))] py-14 sm:py-20">
      <header className="mb-10 border-b border-line pb-7">
        <p className="mb-3 text-[10px] font-bold tracking-[1.4px] text-orange uppercase">
          {user.role} account
        </p>
        <h1 className="font-serif text-[clamp(42px,8vw,64px)] leading-tight font-normal tracking-[-2px]">
          Welcome, {user.name}.
        </h1>
        <p className="mt-3 text-sm text-muted">{user.email}</p>
      </header>

      {(error || notice) && (
        <p
          className={`mb-6 border px-4 py-3 text-sm ${error ? "border-orange/40 bg-orange/5 text-orange" : "border-green/20 bg-green/5 text-green"}`}
          role={error ? "alert" : "status"}
        >
          {error || notice}
        </p>
      )}

      <section className="mb-12 border border-line bg-white p-5 sm:p-7">
        <h2 className="mb-5 font-serif text-2xl font-normal">Profile</h2>
        <form className="flex flex-wrap items-end gap-4" onSubmit={saveProfile}>
          <label className="min-w-[220px] flex-1 space-y-2 text-xs font-bold text-ink">
            Display name
            <input
              className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <button className="h-11 bg-green px-5 text-xs font-bold text-white hover:bg-green-dark">
            Save profile
          </button>
        </form>
      </section>

      {user.role === "User" && (
        <section className="mb-12 border border-line bg-white p-5 sm:p-7">
          <h2 className="mb-2 font-serif text-2xl font-normal">
            Share your stories
          </h2>
          <p className="mb-5 text-sm leading-6 text-muted">
            Request Author access to write and publish stories. An Admin must
            approve your request first.
          </p>
          {user.authorRequestStatus === "pending" ? (
            <p className="text-sm font-bold text-green" role="status">
              Your request is waiting for Admin approval.
            </p>
          ) : (
            <>
              {user.authorRequestStatus === "declined" && (
                <p className="mb-4 text-sm leading-6 text-muted">
                  Your request was declined. You can{" "}
                  <Link className="font-bold text-green hover:text-orange" href="/contact">
                    contact the Admin
                  </Link>{" "}
                  or submit another request.
                </p>
              )}
              <button
                className="h-11 bg-green px-5 text-xs font-bold text-white hover:bg-green-dark"
                type="button"
                onClick={() => void requestAuthorAccess()}
              >
                {user.authorRequestStatus === "declined"
                  ? "Request Author access again"
                  : "Request Author access"}
              </button>
            </>
          )}
        </section>
      )}

      {canManageBlogs && (
        <section className="mb-12">
          {(canCreateBlogs || editingId !== null) && (
            <>
              <div className="mb-5">
                <p className="mb-2 text-[10px] font-bold tracking-[1.4px] text-orange uppercase">
                  Publishing
                </p>
                <h2 className="font-serif text-3xl font-normal">
                  {editingId ? "Edit story" : "Create a story"}
                </h2>
              </div>
              <form
                className="grid gap-4 border border-line bg-white p-5 sm:grid-cols-2 sm:p-7"
                onSubmit={saveBlog}
              >
            <label className="space-y-2 text-xs font-bold text-ink sm:col-span-2">
              Title
              <input
                className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
                value={blogValues.title}
                onChange={(event) => setBlogValues({ ...blogValues, title: event.target.value })}
                minLength={3}
                maxLength={140}
                required
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-ink">
              Category
              <input
                className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
                value={blogValues.category}
                onChange={(event) => setBlogValues({ ...blogValues, category: event.target.value })}
                minLength={2}
                maxLength={40}
                required
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-ink">
              Status
              <select
                className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
                value={blogValues.status}
                onChange={(event) => {
                  const status = event.target.value;
                  if (isBlogStatus(status)) {
                    setBlogValues({ ...blogValues, status });
                  }
                }}
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </label>
            <label className="space-y-2 text-xs font-bold text-ink sm:col-span-2">
              Short description
              <textarea
                className="min-h-20 w-full border border-line bg-paper px-3 py-2 text-sm font-normal outline-none focus:border-green"
                value={blogValues.excerpt}
                onChange={(event) => setBlogValues({ ...blogValues, excerpt: event.target.value })}
                minLength={10}
                maxLength={300}
                required
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-ink sm:col-span-2">
              Story content
              <textarea
                className="min-h-56 w-full border border-line bg-paper px-3 py-2 text-sm font-normal leading-6 outline-none focus:border-green"
                value={blogValues.content}
                onChange={(event) => setBlogValues({ ...blogValues, content: event.target.value })}
                minLength={40}
                maxLength={40000}
                required
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-ink sm:col-span-2">
              Cover image URL
              <input
                className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
                type="url"
                value={blogValues.image}
                onChange={(event) => setBlogValues({ ...blogValues, image: event.target.value })}
                maxLength={2048}
                required
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-ink sm:col-span-2">
              Image description
              <input
                className="h-11 w-full border border-line bg-paper px-3 text-sm font-normal outline-none focus:border-green"
                value={blogValues.imageAlt}
                onChange={(event) => setBlogValues({ ...blogValues, imageAlt: event.target.value })}
                minLength={5}
                maxLength={200}
                required
              />
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                className="h-11 bg-green px-5 text-xs font-bold text-white hover:bg-green-dark disabled:opacity-60"
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : editingId ? "Save changes" : "Create story"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="h-11 border border-line px-5 text-xs font-bold text-muted hover:text-ink"
                  onClick={() => {
                    setEditingId(null);
                    setBlogValues(emptyBlog);
                  }}
                >
                  Cancel edit
                </button>
              )}
            </div>
              </form>
            </>
          )}

          <div className="mt-8">
            <h3 className="mb-4 font-serif text-2xl font-normal">Manage stories</h3>
            {blogs.length === 0 ? (
              <p className="border border-line bg-white p-5 text-sm text-muted">
                You do not have any stories yet.
              </p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {blogs.map((blog) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                    key={blog.id}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-lg">{blog.title}</p>
                      <p className="mt-1 text-xs text-muted">
                        {blog.status} · {blog.category} · {blog.author}
                      </p>
                      {blog.authorId === user.id && (
                        <div className="mt-3 space-y-2">
                          <p className="text-[10px] font-bold tracking-wide text-orange uppercase">
                            Latest comments
                          </p>
                          {(commentsByBlog[blog.id] ?? []).length === 0 ? (
                            <p className="text-xs text-muted">No comments yet.</p>
                          ) : (
                            <ul className="space-y-2">
                              {(expandedCommentsByBlog[blog.id]
                                ? commentsByBlog[blog.id] ?? []
                                : (commentsByBlog[blog.id] ?? []).slice(0, 3)
                              ).map((comment) => (
                                <li
                                  className="flex max-w-2xl items-start justify-between gap-3 border-l-2 border-line pl-3 text-xs leading-5"
                                  key={comment.id}
                                >
                                  <p className="m-0">
                                    <span className="font-bold text-ink">
                                      {comment.name}:{" "}
                                    </span>
                                    <span className="text-muted">{comment.text}</span>
                                  </p>
                                  <button
                                    className="shrink-0 font-bold text-muted hover:text-orange"
                                    type="button"
                                    onClick={() =>
                                      void deleteStoryComment(blog.id, comment)
                                    }
                                  >
                                    Delete
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                          {((commentsByBlog[blog.id] ?? []).length > 3 ||
                            commentsHasMoreByBlog[blog.id]) && (
                            <button
                              className="text-xs font-bold text-green hover:text-orange disabled:opacity-60"
                              type="button"
                              disabled={loadingMoreCommentsFor === blog.id}
                              onClick={() => void toggleStoryComments(blog.id)}
                              aria-expanded={expandedCommentsByBlog[blog.id] ?? false}
                            >
                              {expandedCommentsByBlog[blog.id]
                                ? "Show fewer comments"
                                : "Show more comments"}
                            </button>
                          )}
                          {expandedCommentsByBlog[blog.id] &&
                            commentsHasMoreByBlog[blog.id] && (
                              <button
                                className="ml-4 text-xs font-bold text-green hover:text-orange disabled:opacity-60"
                                type="button"
                                disabled={loadingMoreCommentsFor === blog.id}
                                onClick={() =>
                                  void loadMoreStoryComments(blog.id)
                                }
                              >
                                {loadingMoreCommentsFor === blog.id
                                  ? "Loading..."
                                  : "Load older comments"}
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-3 text-xs font-bold">
                      {user.role !== "Admin" && blog.authorId === user.id && (
                        <button
                          className="text-green hover:text-orange"
                          type="button"
                          onClick={() => editBlog(blog)}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        className="text-orange hover:text-ink"
                        type="button"
                        onClick={() => void deleteBlog(blog)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {user.role === "Admin" && (
        <section>
          <p className="mb-2 text-[10px] font-bold tracking-[1.4px] text-orange uppercase">
            Administration
          </p>
          <h2 className="mb-5 font-serif text-3xl font-normal">Manage users</h2>
          <section className="mb-8 border border-line bg-white p-5 sm:p-7">
            <h3 className="mb-4 font-serif text-2xl font-normal">
              Author access requests
            </h3>
            {authorRequests.length === 0 ? (
              <p className="text-sm text-muted">There are no pending requests.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {authorRequests.map((request) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                    key={request.id}
                  >
                    <div>
                      <p className="text-sm font-bold">{request.name}</p>
                      <p className="mt-1 text-xs text-muted">{request.email}</p>
                    </div>
                    <div className="flex gap-3">
                      <button
                        className="h-10 bg-green px-4 text-xs font-bold text-white hover:bg-green-dark"
                        type="button"
                        onClick={() => void approveAuthorRequest(request.id)}
                      >
                        Approve
                      </button>
                      <button
                        className="h-10 border border-orange px-4 text-xs font-bold text-orange hover:bg-orange hover:text-white"
                        type="button"
                        onClick={() => void declineAuthorRequest(request.id)}
                      >
                        Decline
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="overflow-x-auto border border-line bg-white">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead className="bg-[#efede4] text-[10px] tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((account) => {
                  const isSelf = account.id === user.id;
                  return (
                    <tr key={account.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold">{account.name}{isSelf ? " (you)" : ""}</p>
                        <p className="mt-1 text-xs text-muted">{account.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="border border-line bg-paper px-2 py-2 text-xs"
                          value={account.role}
                          disabled={isSelf}
                          onChange={(event) => {
                            const role = event.target.value;
                            if (isUserRole(role)) {
                              void changeRole(account.id, role);
                            }
                          }}
                          aria-label={`Role for ${account.name}`}
                        >
                          <option value="Admin">Admin</option>
                          <option value="Author">Author</option>
                          <option value="User">User</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {new Date(account.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          className="text-xs font-bold text-orange hover:text-ink disabled:opacity-40"
                          type="button"
                          disabled={isSelf}
                          onClick={() => void deleteUser(account)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
