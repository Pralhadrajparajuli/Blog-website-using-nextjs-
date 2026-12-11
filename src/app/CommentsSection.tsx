"use client";

import { useState, type FormEvent } from "react";
import type { StoryCommentCursor, StoryCommentDto } from "@/lib/types";

export default function CommentsSection({
  storyId,
  storyAuthorId,
  currentUserId,
  initialComments,
  initialHasMoreComments,
}: {
  storyId: string;
  storyAuthorId: string;
  currentUserId: string;
  initialComments: StoryCommentDto[];
  initialHasMoreComments: boolean;
}) {
  const [comments, setComments] = useState(initialComments);
  const [hasMoreComments, setHasMoreComments] = useState(initialHasMoreComments);
  const [isExpanded, setIsExpanded] = useState(false);
  const [commentCursor, setCommentCursor] = useState<StoryCommentCursor | null>(
    initialComments.at(-1)
      ? {
          id: initialComments[initialComments.length - 1].id,
          createdAt: initialComments[initialComments.length - 1].createdAt,
        }
      : null,
  );
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/blogs/${storyId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const result = (await response.json()) as {
        comment?: StoryCommentDto;
        error?: string;
      };

      if (!response.ok || !result.comment) {
        throw new Error(result.error ?? "Unable to post your comment.");
      }

      const newComment = result.comment;
      setComments((current) => [newComment, ...current]);
      setText("");
      setMessage("Your comment was posted.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to post your comment.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function loadMoreComments() {
    if (!commentCursor) return;

    setMessage("");
    setIsLoadingMore(true);
    try {
      const query = new URLSearchParams({
        beforeId: commentCursor.id,
        beforeCreatedAt: commentCursor.createdAt,
      });
      const response = await fetch(
        `/api/blogs/${storyId}/comments?${query.toString()}`,
      );
      const result = (await response.json()) as {
        comments?: StoryCommentDto[];
        hasMore?: boolean;
        error?: string;
      };

      if (!response.ok || !result.comments || typeof result.hasMore !== "boolean") {
        throw new Error(result.error ?? "Unable to load more comments.");
      }

      const additionalComments = result.comments;
      setComments((current) => [...current, ...additionalComments]);
      const lastComment = additionalComments.at(-1);
      if (lastComment) {
        setCommentCursor({
          id: lastComment.id,
          createdAt: lastComment.createdAt,
        });
      }
      setHasMoreComments(result.hasMore);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load more comments.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  function toggleComments() {
    if (isExpanded) {
      setIsExpanded(false);
      return;
    }

    setIsExpanded(true);
    if (comments.length <= 3 && hasMoreComments) {
      void loadMoreComments();
    }
  }

  async function saveComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingCommentId) return;

    setMessage("");
    setIsUpdating(true);
    try {
      const response = await fetch(
        `/api/blogs/${storyId}/comments/${editingCommentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: editText }),
        },
      );
      const result = (await response.json()) as {
        comment?: StoryCommentDto;
        error?: string;
      };

      if (!response.ok || !result.comment) {
        throw new Error(result.error ?? "Unable to update your comment.");
      }

      const updatedComment = result.comment;
      setComments((current) =>
        current.map((comment) =>
          comment.id === updatedComment.id ? updatedComment : comment,
        ),
      );
      setEditingCommentId(null);
      setEditText("");
      setMessage("Your comment was updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to update your comment.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function deleteComment(comment: StoryCommentDto) {
    if (!window.confirm("Delete this comment?")) return;

    setMessage("");
    setIsUpdating(true);
    try {
      const response = await fetch(
        `/api/blogs/${storyId}/comments/${comment.id}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Unable to delete this comment.");
      }

      setComments((current) =>
        current.filter((entry) => entry.id !== comment.id),
      );
      if (editingCommentId === comment.id) {
        setEditingCommentId(null);
        setEditText("");
      }
      setMessage("Comment deleted.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to delete this comment.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <section
      className="mt-14 border-t border-line pt-9"
      aria-labelledby="comments-heading"
    >
      <h2
        className="mb-6 font-serif text-3xl font-normal"
        id="comments-heading"
      >
        Comments
      </h2>

      {comments.length === 0 ? (
        <p className="mb-6 text-sm text-muted">No comments yet.</p>
      ) : (
        <ul className="mb-7 space-y-3">
          {(isExpanded ? comments : comments.slice(0, 3)).map((comment) => (
            <li className="rounded-2xl bg-[#f3f2ee] p-4" key={comment.id}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">
                  {comment.name}
                  {comment.userId === storyAuthorId && (
                    <span className="ml-2 text-[10px] font-normal text-muted">
                      Author
                    </span>
                  )}
                </p>
                <time
                  className="text-xs text-muted"
                  dateTime={comment.createdAt}
                >
                  {comment.createdAt.slice(0, 10)}
                </time>
              </div>
              {editingCommentId === comment.id ? (
                <form className="space-y-3" onSubmit={saveComment}>
                  <textarea
                    className="min-h-20 w-full resize-y border border-line bg-paper px-3 py-2 text-sm leading-6 outline-none focus:border-green"
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                    minLength={1}
                    maxLength={2000}
                    required
                    aria-label="Edit your comment"
                  />
                  <div className="flex gap-4 text-xs font-bold">
                    <button
                      className="text-green hover:text-orange disabled:opacity-60"
                      type="submit"
                      disabled={isUpdating}
                    >
                      Save
                    </button>
                    <button
                      className="text-muted hover:text-ink"
                      type="button"
                      onClick={() => {
                        setEditingCommentId(null);
                        setEditText("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#4e5e55]">
                  {comment.text}
                </p>
              )}
              {editingCommentId !== comment.id && (
                <div className="mt-3 flex gap-4 text-xs font-bold">
                  {comment.userId === currentUserId && (
                    <button
                      className="text-green hover:text-orange"
                      type="button"
                      onClick={() => {
                        setEditingCommentId(comment.id);
                        setEditText(comment.text);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  {(comment.userId === currentUserId ||
                    currentUserId === storyAuthorId) && (
                    <button
                      className="text-muted hover:text-orange disabled:opacity-60"
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void deleteComment(comment)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {(comments.length > 3 || hasMoreComments) && (
        <button
          className="mb-6 text-xs font-bold text-green hover:text-orange disabled:opacity-60"
          type="button"
          onClick={toggleComments}
          disabled={isLoadingMore}
          aria-expanded={isExpanded}
        >
          {isExpanded ? "Show fewer comments" : "Show more comments"}
        </button>
      )}
      {isExpanded && hasMoreComments && (
        <button
          className="mb-6 ml-4 text-xs font-bold text-green hover:text-orange disabled:opacity-60"
          type="button"
          onClick={() => void loadMoreComments()}
          disabled={isLoadingMore}
        >
          {isLoadingMore ? "Loading..." : "Load older comments"}
        </button>
      )}

      <form className="space-y-3" onSubmit={submitComment}>
        <label className="block space-y-2 text-xs font-bold text-ink">
          Write a comment
          <textarea
            className="min-h-24 w-full resize-y border border-line bg-white px-3 py-2 text-sm font-normal leading-6 outline-none focus:border-green"
            value={text}
            onChange={(event) => setText(event.target.value)}
            minLength={1}
            maxLength={2000}
            required
          />
        </label>
        <button
          className="h-10 bg-green px-4 text-xs font-bold text-white hover:bg-green-dark disabled:cursor-wait disabled:opacity-60"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Posting..." : "Comment"}
        </button>
        <p className="min-h-5 text-sm text-muted" role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
