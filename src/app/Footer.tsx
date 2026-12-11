import Link from "next/link";
import BrandMark from "./BrandMark";

export default function Footer() {
  return (
    <footer className="flex min-h-[92px] items-center justify-between gap-5 border-t border-line px-[max(32px,_calc((100%_-_1200px)/2))] py-5 text-[10px] text-muted max-sm:min-h-[140px] max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:gap-3 max-sm:px-5 max-sm:py-[22px]">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 font-serif text-xl font-bold tracking-[-1.2px] text-ink"
      >
        <BrandMark className="size-7" />
        <span>
          The <span className="font-normal italic text-orange">Insight Hub</span>
        </span>
      </Link>
      <span className="font-serif text-xs italic text-green max-sm:w-full max-sm:text-center">
        Made for the curious, wherever you are.
      </span>
      <span className="text-right max-sm:w-full max-sm:text-left">
        &copy; {new Date().getFullYear()} The Insight Hub. All rights reserved.
      </span>
    </footer>
  );
}
