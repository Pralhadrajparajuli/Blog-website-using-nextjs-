import Link from "next/link";
import { getBlogsForViewer, toBlogCard } from "@/lib/blogs";

export const dynamic = "force-dynamic";

export default async function Blogs() {
  const stories = (await getBlogsForViewer(null)).map(toBlogCard);

  return (
    <main className="min-h-[calc(100vh_-_82px)] px-[max(32px,_calc((100%_-_1200px)/2))] pt-[75px] pb-[110px] max-sm:px-5 max-sm:pt-[62px] max-sm:pb-[75px]">
      <header className="mb-12 max-w-[650px] max-sm:mb-[34px]">
        <p className="mb-0 flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-muted uppercase">
          <span className="size-[7px] shrink-0 rounded-full bg-orange" />
          The journal
        </p>
        <h1 className="mt-[17px] mb-[17px] font-serif text-[clamp(48px,6vw,72px)] leading-[1.05] font-normal tracking-[-2px]">
          Stories for the <em className="font-normal text-orange">curious.</em>
        </h1>
        <p className="m-0 max-w-[490px] text-sm leading-[1.8] text-muted">
          Notes on making, noticing, and learning. Settle in, find a thread,
          and follow it somewhere interesting.
        </p>
      </header>

      <section
        className="grid grid-cols-3 gap-6 max-sm:grid-cols-1 max-sm:gap-[18px]"
        aria-label="All stories"
      >
        {stories.map((story) => (
          <article
            className="flex flex-col overflow-hidden border border-line bg-[#fffefa] scroll-mt-[102px]"
            id={story.slug}
            key={story.slug}
          >
            <div
              className="h-[235px] bg-cover bg-center max-sm:h-[240px]"
              role="img"
              aria-label={story.imageAlt}
              style={{ backgroundImage: `url("${story.image}")` }}
            />
            <div className="flex flex-1 flex-col p-[22px]">
              <span className="text-[9px] font-bold tracking-[1.2px] text-[#bd6b4c] uppercase">
                {story.category}
              </span>
              <h2 className="mt-2.5 mb-2.5 font-serif text-2xl font-normal tracking-[-0.6px]">
                <Link
                  href={`/blogs/${story.slug}`}
                  className="transition-colors hover:text-green motion-reduce:transition-none"
                >
                  {story.title}
                </Link>
              </h2>
              <p className="m-0 text-xs leading-[1.7] text-muted">
                {story.description}
              </p>
              <div className="mt-auto flex items-center gap-2 pt-3 text-[10px] text-muted">
                <span>By {story.author}</span>
                <span className="size-[3px] rounded-full bg-[#b7b2a7]" aria-hidden="true" />
                <span>{story.readTime}</span>
              </div>
              <Link
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-green hover:text-orange"
                href={`/blogs/${story.slug}`}
              >
                Read more <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        ))}
        {stories.length === 0 && (
          <p className="col-span-full border border-line bg-white px-5 py-8 text-sm text-muted">
            No published stories yet. Check back soon.
          </p>
        )}
      </section>
    </main>
  );
}
