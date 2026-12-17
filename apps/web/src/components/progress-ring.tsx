"use client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function ProgressRing({
  value = 0,
  size = 132,
  stroke = 11,
  label,
  sub,
  tone = "default",
}: {
  value?: number;
  size?: number;
  stroke?: number;
  label: string;
  sub?: string;
  /** "invert" is for dark (ink) cards */
  tone?: "default" | "invert";
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(Math.max(value, 0), 100) / 100) * c;
  const inv = tone === "invert";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className={cn("fill-none", inv ? "stroke-white/15" : "stroke-secondary")} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn("fill-none", inv ? "stroke-accent" : "stroke-primary")}
          style={{ strokeDasharray: c }}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={cn("font-heading font-black", size < 80 ? "text-[13px]" : "text-xl", inv ? "text-white" : "text-foreground")}>{label}</span>
        {sub && <span className="mt-0.5 max-w-[80%] text-[10.5px] leading-tight opacity-80">{sub}</span>}
      </div>
    </div>
  );
}
