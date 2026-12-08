"use client";

import Link from "next/link";
import { useState } from "react";
import type { BlogCardDto } from "@/lib/types";

export default function FeaturedStories({ stories }: { stories: BlogCardDto[] }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const categories = ["All", ...new Set(stories.map((story) => story.category))];
  const filteredStories =
    activeCategory === "All"
      ? stories
      : stories.filter((story) => story.category === activeCategory);

  return (
    <section
      className="mx-auto w-[min(1200px,_calc(100%_-_64px))] scroll-mt-[100px] py-[104px] pb-28 max-sm:w-[calc(100%_-_40px)] max-sm:py-[73px] max-sm:pb-[78px]"
      id="latest"
    >
      <div className="mb-[30px] flex items-end justify-between max-sm:items-start max-sm:gap-5">
        <div>
          <p className="mb-0 flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-muted uppercase">
            <span className="size-[7px] shrink-0 rounded-full bg-orange" />
            Fresh from the journal
          </p>
          <h2 className="mt-[13px] mb-0 font-serif text-[clamp(38px,4vw,52px)] leading-[1.05] font-normal tracking-[-2px] max-sm:text-[39px]">
            A few good reads<span className="text-orange">.</span>
          </h2>
        </div>
        <Link
          href="/blogs"
          className="inline-flex items-center gap-2.5 border-b border-[#c9c7bc] pb-[5px] text-xs font-bold text-green transition-colors hover:border-orange hover:text-orange motion-reduce:transition-none max-sm:mt-[30px] max-sm:whitespace-nowrap"
        >
          All stories <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="mb-[30px] flex flex-wrap gap-2 max-sm:mb-[22px] max-sm:gap-1.5" aria-label="Filter stories by topic">
        {categories.map((category) => {
          const isSelected = activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              className={`min-h-[34px] rounded-full border px-3.5 text-[11px] transition-colors motion-reduce:transition-none max-sm:px-[11px] ${
                isSelected
                  ? "border-green bg-green text-white"
                  : "border-line bg-transparent text-muted hover:border-green hover:bg-green hover:text-white"
              }`}
              aria-pressed={isSelected}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-[22px] max-md:grid-cols-2 max-md:gap-y-[34px] max-sm:grid-cols-1 max-sm:gap-[27px]">
        {filteredStories.map((story, index) => (
          <Link
            className="group block min-w-0"
            href={`/blogs/${story.slug}`}
            key={story.title}
            aria-label={`Read ${story.title}`}
          >
            <div className="relative h-[250px] overflow-hidden bg-[#d9dfd0] max-md:h-[300px] max-sm:h-[min(78vw,370px)]">
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-[450ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.045] motion-reduce:transition-none"
                role="img"
                aria-label={story.imageAlt}
                style={{ backgroundImage: `url("${story.image}")` }}
              />
              <span className="absolute top-3 left-3 z-10 grid size-8 place-items-center bg-paper font-serif text-[10px] text-green italic">
                0{index + 1}
              </span>
              <span className="absolute right-3 bottom-3 z-10 grid size-8 place-items-center bg-paper text-base text-green transition-colors group-hover:bg-orange group-hover:text-white motion-reduce:transition-none" aria-hidden="true">
                ↗
              </span>
            </div>
            <div className="px-0.5 pt-[17px] max-sm:pt-[14px]">
              <span className="text-[9px] font-bold tracking-[1.3px] text-[#bd6b4c] uppercase">
                {story.category}
              </span>
              <h3 className="mt-[9px] mb-[15px] min-h-[54px] font-serif text-[19px] leading-[1.25] font-normal tracking-[-0.3px] max-sm:mb-3 max-sm:min-h-0 max-sm:max-w-[370px] max-sm:text-[21px]">
                {story.title}
              </h3>
              <div className="flex items-center gap-2 text-[10px] text-muted">
                <span>{story.author}</span>
                <span className="size-[3px] rounded-full bg-[#b7b2a7]" aria-hidden="true" />
                <span>{story.readTime}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {filteredStories.length === 0 && (
        <p className="border border-line bg-white px-5 py-8 text-sm text-muted">
          No published stories yet. Check back soon.
        </p>
      )}
    </section>
  );
}
