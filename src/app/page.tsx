import Link from "next/link";
import BrandMark from "./BrandMark";
import FeaturedStoryHero from "./FeaturedStoryHero";
import FeaturedStories from "./FeaturedStories";
import { getBlogsForViewer, toBlogCard } from "@/lib/blogs";

export const dynamic = "force-dynamic";

export default async function Home() {
  const stories = (await getBlogsForViewer(null)).map(toBlogCard);
  const seenCategories = new Set<string>();
  const latestStoriesByCategory = stories.filter((story) => {
    if (seenCategories.has(story.category)) {
      return false;
    }

    seenCategories.add(story.category);
    return true;
  });

  return (
    <main>
      <section className="mx-auto grid min-h-[635px] w-[min(1200px,_calc(100%_-_64px))] grid-cols-[1.02fr_.98fr] items-center gap-16 py-[62px] pb-[74px] max-md:min-h-[570px] max-md:gap-[35px] max-sm:min-h-0 max-sm:w-[calc(100%_-_40px)] max-sm:grid-cols-1 max-sm:gap-[43px] max-sm:py-[62px] max-sm:pb-[55px]">
        <div className="pb-2 pl-[18px] max-md:pl-0">
          <p className="mb-0 flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-muted uppercase">
            <span className="size-[7px] shrink-0 rounded-full bg-orange" />
            A little room to think
          </p>
          <h1 className="mt-[26px] mb-[22px] max-w-[600px] font-serif text-[clamp(54px,6.1vw,78px)] leading-[0.99] font-normal tracking-[-4px] max-md:text-[clamp(50px,7vw,66px)] max-sm:mt-[21px] max-sm:text-[clamp(53px,13vw,72px)] max-sm:tracking-[-3px]">
            Little Stories.
            <span className="block">
              <em className="font-normal text-orange">Big Perspectives.</em>
            </span>
          </h1>
          <p className="m-0 max-w-[430px] text-[15px] leading-[1.8] text-muted max-sm:text-sm">
            A journal for curious minds. Find thoughtful reads on creativity,
            culture, and making a little more of the everyday.
          </p>
          <div className="mt-8 flex items-center gap-[27px]">
            <Link
              href="/blogs"
              className="inline-flex min-h-[50px] items-center justify-center gap-3.5 rounded-[3px] bg-green px-5 text-xs font-bold text-white transition-[background,transform] hover:-translate-y-0.5 hover:bg-green-dark motion-reduce:transition-none"
            >
              Explore stories <span className="text-base text-[#f2ad8d]" aria-hidden="true">↗</span>
            </Link>
            <Link
              href="#latest"
              className="inline-flex items-center gap-2.5 text-xs font-bold text-green"
            >
              Take a look <span className="text-base" aria-hidden="true">↓</span>
            </Link>
          </div>
          <div className="mt-[46px] flex items-center gap-2.5 font-serif text-sm text-[#898c82] italic max-sm:mt-8">
            <span className="text-xl text-orange not-italic" aria-hidden="true">✳</span>
            <span>A slower scroll for a faster world.</span>
          </div>
        </div>

        <FeaturedStoryHero stories={latestStoriesByCategory} />
      </section>

      <div className="overflow-hidden bg-green text-[#f6f2e8]">
        <p className="sr-only">
          Topics in the journal: Curiosity, Creativity, Everyday life, Good ideas.
        </p>
        <div className="topic-marquee-track flex w-max items-center py-[18px] font-serif text-base italic" aria-hidden="true">
          <div className="topic-marquee-group flex shrink-0 items-center gap-x-[35px] px-5">
            <span>Curiosity</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i><span>Creativity</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i>
            <span>Everyday life</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i><span>Good ideas</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i>
          </div>
          <div className="topic-marquee-group topic-marquee-copy flex shrink-0 items-center gap-x-[35px] px-5">
            <span>Curiosity</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i><span>Creativity</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i>
            <span>Everyday life</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i><span>Good ideas</span><i className="text-[13px] text-[#f0a27f] not-italic">✳</i>
          </div>
        </div>
      </div>

      <FeaturedStories stories={stories.slice(0, 4)} />

      <section
        className="mx-auto mb-[100px] grid min-h-[330px] w-[min(1200px,_calc(100%_-_64px))] grid-cols-[0.72fr_1.28fr] items-center gap-[82px] scroll-mt-[100px] bg-[#efede4] px-[11%] py-[55px] max-md:gap-10 max-md:px-[7%] max-sm:mb-[70px] max-sm:w-[calc(100%_-_40px)] max-sm:grid-cols-1 max-sm:gap-[30px] max-sm:px-[25px] max-sm:pt-[38px] max-sm:pb-[42px]"
        id="about"
      >
        <div className="relative mx-auto grid size-[190px] place-items-center justify-self-center rounded-full border border-[#c7c7b9] text-green max-sm:size-[130px]">
          <BrandMark className="size-[112px] max-sm:size-[82px]" />
          <i className="absolute top-4 right-[5px] text-[35px] text-orange not-italic max-sm:top-2 max-sm:right-0 max-sm:text-[27px]" aria-hidden="true">✳</i>
        </div>
        <div>
          <p className="mb-0 flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-muted uppercase">
            <span className="size-[7px] shrink-0 rounded-full bg-orange" />
            A note from us
          </p>
          <h2 className="mt-[15px] mb-[15px] max-w-[450px] font-serif text-[clamp(36px,4vw,48px)] leading-[1.05] font-normal tracking-[-2px] max-sm:text-[39px]">
            Ideas worth exploring.
          </h2>
          <p className="mb-[23px] max-w-[480px] text-[13px] leading-[1.9] text-muted">
            The Insight Hub is an independent journal about the ideas, people, and
            small moments that make a life feel full. No noise, just something
            good to think about.
          </p>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2.5 border-b border-[#c9c7bc] pb-[5px] text-xs font-bold text-green transition-colors hover:border-orange hover:text-orange motion-reduce:transition-none"
          >
            Get to know our stories <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <footer className="flex min-h-[92px] items-center justify-between gap-5 px-[max(32px,_calc((100%_-_1200px)/2))] py-5 text-[10px] text-muted max-sm:min-h-[116px] max-sm:flex-wrap max-sm:gap-x-[14px] max-sm:gap-y-[7px] max-sm:px-5 max-sm:py-[22px]">
        <Link href="/" className="inline-flex items-center gap-2.5 font-serif text-xl font-bold tracking-[-1.2px] text-ink">
          <BrandMark className="size-7" />
          <span>The <span className="font-normal italic text-orange">Insight Hub</span></span>
        </Link>
        <span className="max-sm:order-1 max-sm:w-full">Made for the curious, wherever you are.</span>
      </footer>
    </main>
  );
}
