export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`grid place-items-center rounded-full bg-orange text-white ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="w-[70%] stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]"
      >
        <path d="M4 8h7M7.5 8v16M4 24h7" />
        <path d="M16 8v16m11-16v16m-11-8h11" />
      </svg>
    </span>
  );
}
