import { cn } from "@/lib/utils";

/** Brand-styled stand-in when a product has no image yet (decorative only). */
export function ProductPlaceholder({ arabicText, className }: { arabicText: string; className?: string }) {
  return (
    <div aria-hidden className={cn("flex h-full w-full items-center justify-center bg-linen p-6", className)}>
      <span
        lang="ar"
        dir="rtl"
        className="line-clamp-3 text-center font-kufi text-3xl leading-relaxed text-gold md:text-4xl"
      >
        {arabicText || "هلال"}
      </span>
    </div>
  );
}
