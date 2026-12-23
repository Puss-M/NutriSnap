import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cn("text-ink", className)}
    >
      <rect width="40" height="40" rx="12" fill="currentColor" />
      <path
        d="M10.5 26.4c5.7-1.2 10.2-5 12.8-12 1 4.7 3.2 7.9 7 9.9-6.7 1.9-13.1 2.5-19.8 2.1Z"
        fill="#f3f1ea"
      />
      <path
        d="M13.8 26.2c3.2-2.5 5.8-5.7 7.7-9.6"
        fill="none"
        stroke="#17865c"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="27.6" cy="12.4" r="2.6" fill="#f2c46d" />
    </svg>
  );
}
