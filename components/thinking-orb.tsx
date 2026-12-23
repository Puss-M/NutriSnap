import { cn } from "@/lib/utils";

/**
 * The "AI is thinking" indicator: a rotating conic halo around a breathing
 * sphere. Pure CSS, no dependency, and disabled under prefers-reduced-motion
 * by the global rule in globals.css.
 */
export function ThinkingOrb({
  label = "AI 正在思考",
  small = false,
}: {
  label?: string;
  small?: boolean;
}) {
  return (
    <span className={cn("thinking-orb", small && "thinking-orb--sm")} role="status" aria-label={label}>
      <span className="thinking-orb__halo" aria-hidden="true" />
      <span className="thinking-orb__core" aria-hidden="true" />
    </span>
  );
}
