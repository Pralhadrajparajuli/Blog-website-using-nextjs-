import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getStoryComments } from "@/lib/comments";
import { getBlogBySlug } from "@/lib/blogs";
import CommentsSection from "@/app/CommentsSection";
import StoryShare from "@/app/StoryShare";

export const dynamic = "force-dynamic";

export default async function BlogStoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/blogs/${slug}`)}`);
  }

  const story = await getBlogBySlug(slug, user);

  if (!story) {
    notFound();
  }

  const loadedComments =
    story.status === "Published"
      ? await getStoryComments(story.id, { limit: 4 })
      : [];
  const comments = loadedComments.slice(0, 3);

  return (
    <main className="mx-auto w-[min(760px,_calc(100%_-_40px))] py-14 sm:py-20">
      <Link
        href="/blogs"
        className="mb-9 inline-flex items-center gap-2 text-xs font-bold text-green hover:text-orange"
      >
        <span aria-hidden="true">←</span> All stories
      </Link>

      <article>
        <header className="mb-8">
          <p className="mb-4 text-[10px] font-bold tracking-[1.3px] text-orange uppercase">
            {story.category}
          </p>
          <h1 className="mb-5 font-serif text-[clamp(42px,8vw,68px)] leading-[1.05] font-normal tracking-[-2px]">
            {story.title}
          </h1>
          <p className="mb-4 text-xs font-bold text-green">By {story.author}</p>
          <p className="max-w-[620px] text-lg leading-8 text-muted">
            {story.description}
          </p>
        </header>

        <div
          className="mb-9 h-[min(62vw,420px)] bg-cover bg-center"
          role="img"
          aria-label={story.imageAlt}
          style={{ backgroundImage: `url("${story.image}")` }}
        />

        <div className="space-y-6 text-[15px] leading-8 text-[#4e5e55]">
          {story.content.split(/\n\s*\n/).filter(Boolean).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>

      <StoryShare title={story.title} />

      {story.status === "Published" && (
        <CommentsSection
          storyId={story.id}
          storyAuthorId={story.authorId}
          currentUserId={user.id}
          initialComments={comments}
          initialHasMoreComments={loadedComments.length > comments.length}
        />
      )}

      <div className="mt-12 border-t border-line pt-7">
        <Link
          href="/blogs"
          className="inline-flex items-center gap-2 text-xs font-bold text-green hover:text-orange"
        >
          Explore more stories <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
