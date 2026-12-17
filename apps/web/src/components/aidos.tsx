import { useId } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { AidosLine, AidosMood } from "@/lib/aidos";

/**
 * Aidos, 8-10 year old boy from Kokshetau. Pure SVG, no external images.
 * Source of truth for the drawing: public/aidos-final.svg (approved). Paths and colors below are copied from it as is.
 * Moods change only the arms and the mouth. Rules and colors: docs/aidos.md. Do not change them without the owner's request.
 */

const OUTLINE = "#3A2618";
const SKIN = "#F5C9A0";

/** One "қошқар мүйіз" ornament path (used 4 times on the tubeteika: cream outline + gold, left and right). */
const RAM_HORN =
  "M0 -30 L0 8 M0 8 C-3 -4 -14 -10 -24 -4 C-33 2 -29 16 -19 15 C-12 14 -12 5 -18 6 M0 8 C3 -4 14 -10 24 -4 C33 2 29 16 19 15 C12 14 12 5 18 6 M0 -16 C-5 -24 -15 -24 -16 -16 C-17 -10 -10 -9 -10 -13 M0 -16 C5 -24 15 -24 16 -16 C17 -10 10 -9 10 -13";

function Horn({ x, rot }: { x: number; rot: number }) {
  const t = `translate(${x} 86) rotate(${rot}) scale(.62)`;
  return (
    <>
      <path d={RAM_HORN} transform={t} fill="none" stroke="#FFF1D6" strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d={RAM_HORN} transform={t} fill="none" stroke="#F5B014" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** Ears, head and hair. */
function HeadBase() {
  return (
    <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="68" cy="152" r="14" fill={SKIN} />
      <path d="M64 148 C68 152 68 156 64 158" fill="none" strokeWidth="2" />
      <circle cx="192" cy="152" r="14" fill={SKIN} />
      <path d="M196 148 C192 152 192 156 196 158" fill="none" strokeWidth="2" />
      <path d="M66 142 C66 104 92 86 130 86 C168 86 194 104 194 142 C194 186 168 206 130 206 C92 206 66 186 66 142 Z" fill={SKIN} />
      <path
        d="M67 140 C66 124 74 114 86 114 L174 114 C186 114 194 124 193 140 C187 132 181 131 175 134 C172 125 164 123 158 128 C152 119 142 119 136 126 C128 117 116 119 112 128 C106 122 96 124 94 133 C86 128 75 132 67 140 Z"
        fill="#2E211B"
      />
    </g>
  );
}

/** The signature tubeteika: always present. Brown, gold ram's-horn ornament, smooth rim, gold bead. */
function Tubeteika({ uid }: { uid: string }) {
  return (
    <g>
      <path d="M64 106 C66 82 96 64 130 50 C164 64 194 82 196 106 Z" fill="#8A5530" stroke={OUTLINE} strokeWidth="3" />
      <path d="M130 50 C126 70 126 88 130 100" fill="none" stroke="#FFF1D6" strokeWidth="2.4" />
      <g clipPath={`url(#${uid}-dome)`}>
        <Horn x={106} rot={-12} />
        <Horn x={154} rot={12} />
      </g>
      <path d="M62 104 C92 94 168 94 198 104 L198 122 C168 112 92 112 62 122 Z" fill="#74441F" stroke={OUTLINE} strokeWidth="3" />
      <path d="M63 122 C92 112 168 112 197 122" fill="none" stroke="#FFF1D6" strokeWidth="2" />
      <circle cx="130" cy="50" r="4" fill="#F5B014" stroke={OUTLINE} strokeWidth="2" />
    </g>
  );
}

/** Brows, eyes (blink group `.eyes`), freckles, blush, nose and mouth. Only the mouth depends on the mood. */
function Features({ mood }: { mood: AidosMood }) {
  return (
    <g strokeLinecap="round">
      <path d="M97 133 C102 126 113 126 118 131 M142 131 C147 126 158 126 163 133" fill="none" stroke={OUTLINE} strokeWidth="4.5" />
      <g className="eyes aidos-blink">
        <ellipse cx="108" cy="153" rx="10" ry="12" fill="#3B2416" />
        <ellipse cx="152" cy="153" rx="10" ry="12" fill="#3B2416" />
        <circle cx="111.5" cy="148" r="4" fill="#fff" />
        <circle cx="155.5" cy="148" r="4" fill="#fff" />
        <circle cx="105" cy="158" r="1.8" fill="#fff" />
        <circle cx="149" cy="158" r="1.8" fill="#fff" />
      </g>
      <g fill="#C98A5E" opacity=".7">
        <circle cx="90" cy="168" r="1.6" />
        <circle cx="96" cy="172" r="1.6" />
        <circle cx="89" cy="175" r="1.6" />
        <circle cx="170" cy="168" r="1.6" />
        <circle cx="164" cy="172" r="1.6" />
        <circle cx="171" cy="175" r="1.6" />
      </g>
      <ellipse cx="93" cy="176" rx="10" ry="6" fill="#F08F86" opacity=".45" />
      <ellipse cx="167" cy="176" rx="10" ry="6" fill="#F08F86" opacity=".45" />
      <path d="M125 166 C127 170 133 170 135 166" fill="none" stroke={OUTLINE} strokeWidth="2.5" />
      {mood === "think" ? (
        /* small mouth */
        <path d="M118 184 C124 192 136 192 142 184 C136 186 124 186 118 184 Z" fill="#8E3B32" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <>
          <path d="M108 178 C112 200 148 200 152 178 C140 182 120 182 108 178 Z" fill="#8E3B32" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M111 179.5 C124 183 136 183 149 179.5 L148 184 C136 187 124 187 112 184 Z" fill="#fff" />
          <path d="M121 193 C126 196 134 196 139 193 C135 189 125 189 121 193 Z" fill="#F07A84" />
        </>
      )}
    </g>
  );
}

const ARM_PATH = "M166 248 C186 240 204 224 214 202";
const HAND_PATH =
  "M206 196 C204 186 206 176 210 172 C212 170 215 172 214 176 L214 186 L216 170 C217 166 221 166 221 170 L221 186 L224 174 C225 170 229 171 228 175 L226 190 L231 184 C233 181 237 183 235 187 L228 200 C224 208 214 210 208 204 Z";

/** Raised right arm exactly as in the approved file. */
function RaisedArm({ className }: { className?: string }) {
  return (
    <g className={className} stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
      <path d={ARM_PATH} fill="none" strokeWidth="19" />
      <path d={ARM_PATH} fill="none" stroke={SKIN} strokeWidth="13" />
      <path d={HAND_PATH} fill={SKIN} strokeWidth="2.6" />
    </g>
  );
}

/** Hanging left arm exactly as in the approved file. */
function HangingArm() {
  return (
    <g stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
      <path d="M92 250 C84 266 80 282 82 298" fill="none" strokeWidth="19" />
      <path d="M92 250 C84 266 80 282 82 298" fill="none" stroke={SKIN} strokeWidth="13" />
      <circle cx="82" cy="302" r="10.5" fill={SKIN} strokeWidth="3" />
    </g>
  );
}

const MIRROR = "translate(260 0) scale(-1 1)";

/**
 * Aidos in full height (approved drawing).
 * Moods change only arms and mouth: hi (waves, as in the file), happy (both arms down),
 * think (hand at the chin, small mouth), proud (both arms up).
 */
export function AidosFull({ mood = "hi", className, style, title }: { mood?: AidosMood; className?: string; style?: CSSProperties; title?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 260 440"
      className={cn("aidos-svg shrink-0", className)}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`${uid}-dome`}>
          <path d="M64 106 C66 82 96 64 130 50 C164 64 194 82 196 106 Z" />
        </clipPath>
      </defs>
      {/* shadow, legs, shoes */}
      <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="130" cy="426" rx="60" ry="8" fill="#000" opacity=".12" stroke="none" />
        <path d="M104 300 L105 388 L126 388 L128 300 Z" fill="#2F4A63" />
        <path d="M132 300 L134 388 L155 388 L156 300 Z" fill="#2F4A63" />
        <path d="M90 404 C90 390 98 384 112 384 L126 384 L127 404 Z" fill="#FFFFFF" />
        <path d="M133 384 L148 384 C162 384 170 390 170 404 L133 404 Z" fill="#FFFFFF" />
        <path d="M90 404 L127 404 M133 404 L170 404" stroke="#F5B014" strokeWidth="5" />
      </g>

      {/* arms that sit behind the shirt */}
      {mood === "proud" ? (
        <>
          <g transform={MIRROR}><RaisedArm /></g>
          <RaisedArm />
        </>
      ) : (
        <>
          <HangingArm />
          {mood === "hi" ? <RaisedArm className="arm aidos-wave" /> : mood === "happy" ? <g transform={MIRROR}><HangingArm /></g> : null}
        </>
      )}

      {/* shirt, collar, neck */}
      <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M102 222 C90 226 82 236 80 250 L96 258 L100 256 L100 312 L160 312 L160 256 L164 258 L178 248 C176 236 170 226 158 222 C150 230 110 230 102 222 Z" fill="#FFF4E0" />
        <path d="M108 222 C116 236 144 236 152 222" fill="none" stroke={OUTLINE} strokeWidth="9" />
        <path d="M108 222 C116 236 144 236 152 222" fill="none" stroke="#8A5530" strokeWidth="5" />
        <path d="M110 224 C118 234 142 234 150 224" fill="none" stroke="#F5B014" strokeWidth="1.6" strokeDasharray="3 3" />
        <path d="M120 200 L120 224 C126 229 134 229 140 224 L140 200 Z" fill={SKIN} />
      </g>

      <HeadBase />
      <Tubeteika uid={uid} />
      <Features mood={mood} />

      {/* thinking: hand at the chin (drawn over the face) */}
      {mood === "think" && (
        <g stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
          <path d="M168 250 L182 278 L154 224" fill="none" strokeWidth="19" />
          <path d="M168 250 L182 278 L154 224" fill="none" stroke={SKIN} strokeWidth="13" />
          <circle cx="146" cy="212" r="11.5" fill={SKIN} strokeWidth="3" />
          <path d="M139 207 C143 204 147 205 150 208" fill="none" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

/** Aidos's head with the tubeteika only: avatars, logo, chat header and other small places. */
export function AidosHead({ mood = "happy", className, style, title }: { mood?: AidosMood; className?: string; style?: CSSProperties; title?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="48 38 164 176"
      className={cn("aidos-svg shrink-0", className)}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`${uid}-dome`}>
          <path d="M64 106 C66 82 96 64 130 50 C164 64 194 82 196 106 Z" />
        </clipPath>
      </defs>
      <HeadBase />
      <Tubeteika uid={uid} />
      <Features mood={mood} />
    </svg>
  );
}

/** Aidos's head in a soft round badge: avatars, chat header, notifications. */
export function AidosBadge({ size = 44, mood = "happy", className, online }: { size?: number; mood?: AidosMood; className?: string; online?: boolean }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center rounded-full bg-accent-soft ring-2 ring-white/70", className)} style={{ width: size, height: size }}>
      <span className="grid h-full w-full place-items-center overflow-hidden rounded-full">
        <AidosHead mood={mood} className="h-[88%] w-[88%]" />
      </span>
      {online && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-success" />}
    </span>
  );
}

/** A speech bubble with Aidos's head: Kazakh large, Russian translation smaller underneath (only when `showRu`). */
export function AidosSay({
  mood = "happy",
  line,
  showRu = false,
  className,
  size = 72,
}: {
  mood?: AidosMood;
  line: AidosLine | { kk: string; ru?: string };
  /** Off by default: SpeakQaz is Kazakh-only. Turn on for bilingual surfaces. */
  showRu?: boolean;
  className?: string;
  size?: number;
}) {
  return (
    <div className={cn("flex items-end gap-2.5", className)}>
      <AidosHead mood={mood} title="Айдос" style={{ width: size, height: size * 1.07 }} />
      <div className="relative mb-2 min-w-0 flex-1 rounded-[22px] rounded-bl-md border border-border bg-card px-4 py-3 shadow-soft">
        <span className="absolute -left-[7px] bottom-3 h-3.5 w-3.5 rotate-45 border-b border-l border-border bg-card" aria-hidden="true" />
        <p className="relative text-[17px] font-extrabold leading-snug text-foreground">{line.kk}</p>
        {showRu && line.ru && <p className="relative mt-1 text-[13px] font-semibold leading-snug text-muted-foreground">{line.ru}</p>}
      </div>
    </div>
  );
}
