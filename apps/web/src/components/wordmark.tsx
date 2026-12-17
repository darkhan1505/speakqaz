import { cn } from "@/lib/utils";
import { AidosHead } from "@/components/aidos";

export function Wordmark({
  className,
  tone = "default",
  showText = true,
}: {
  className?: string;
  tone?: "default" | "invert";
  showText?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-[14px]", tone === "invert" ? "bg-card" : "bg-accent-soft ring-1 ring-accent/40")}>
        <AidosHead mood="happy" className="h-[34px] w-[34px]" />
      </span>
      {showText && (
        <span className={cn("font-heading text-[21px] font-black tracking-tight", tone === "invert" ? "text-ink-foreground" : "text-foreground")}>
          Speak<span className={tone === "invert" ? "text-accent" : "text-primary"}>Qaz</span>
        </span>
      )}
    </span>
  );
}
