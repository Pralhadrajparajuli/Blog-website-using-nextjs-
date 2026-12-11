"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BlogCardDto } from "@/lib/types";

export default function FeaturedStoryHero({ stories }: { stories: BlogCardDto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (stories.length < 2) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((currentIndex) => (currentIndex + 1) % stories.length);
    }, 3000);

    return () => window.clearInterval(intervalId);
  }, [stories.length]);

  const featuredStory = stories[activeIndex];

  return (
    <div className="relative min-h-[470px] overflow-visible bg-[#d7d4c3] max-md:min-h-[410px] max-sm:ml-4 max-sm:min-h-[420px]">
      <div
        className="absolute inset-0 bg-cover bg-center"
        role="img"
        aria-label={featuredStory?.imageAlt ?? "A sunlit desk with an open notebook and a cup of coffee"}
        style={{
          backgroundImage: `linear-gradient(180deg, rgb(20 31 25 / 3%) 30%, rgb(20 31 25 / 65%) 100%), url("${featuredStory?.image ?? "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1400&q=90"}")`,
        }}
      />
      <div className="absolute top-[23px] right-6 left-6 flex justify-between text-[9px] font-bold tracking-[1.7px] text-white [text-shadow:0_1px_5px_rgb(0_0_0/30%)]">
        <span>FEATURED STORY</span>
        <span>NO. 08</span>
      </div>
      <div className="absolute right-[34px] bottom-8 left-[34px] text-white max-sm:right-[22px] max-sm:bottom-[25px] max-sm:left-[22px]">
        <p className="mb-3 text-[9px] font-bold tracking-[1.6px] text-[#f7bd9f]">
          {featuredStory?.category ?? "A LITTLE ROOM TO THINK"}
        </p>
        <h2 className="mb-[19px] font-serif text-[clamp(30px,3.5vw,43px)] leading-[1.04] font-normal tracking-[-1px]">
          {featuredStory?.title ?? "Thoughtful stories for curious minds."}
        </h2>
        <Link
          href={featuredStory ? `/blogs/${featuredStory.slug}` : "/blogs"}
          className="inline-flex items-center gap-[9px] border-b border-white/55 pb-[5px] text-[11px]"
        >
          {featuredStory ? "Read the story" : "Explore stories"} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="absolute top-[50px] left-[-38px] flex size-[100px] -rotate-10 flex-col items-center justify-center rounded-full border border-white/60 bg-orange font-serif text-[13px] leading-[1.2] text-white italic shadow-[0_8px_25px_rgb(61_54_45/14%)] max-sm:top-[-27px] max-sm:left-[-17px] max-sm:size-[85px] max-sm:text-[11px]">
        <span>Take your</span>
        <strong className="text-[21px] font-normal max-sm:text-lg">time.</strong>
      </div>
    </div>
  );
}
