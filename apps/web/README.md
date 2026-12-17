# SpeakQaz AI — web

Next.js (App Router, TypeScript, Tailwind v4) frontend for SpeakQaz AI: a Kazakh-language English tutor for grades 1–4 with the character and AI helper "Aidos" (see docs/aidos.md). It recreates the owner's original prototype (design tokens, copy and layouts) as editable source.

## Run

```bash
pnpm install
cp .env.example .env.local      # optional
pnpm dev                        # http://localhost:3000
pnpm build && pnpm start
pnpm lint
```

| Env var | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | NestJS API base URL |
| `NEXT_PUBLIC_USE_MOCKS` | `0` | `1` = in-client fixtures (`src/lib/mocks.ts`), no API needed |

Demo user (real API): `demo@speakqaz.kz` / `demo12345`. With mocks any email + 8+ char password logs in.

## Structure

- `src/app` — `/` landing, `/auth`, `/app` (dashboard), `/app/lesson/[id]`, `/app/speak`, `/app/profile`, `/test`
- `src/components/ui` — shadcn-style primitives (button, input, label, accordion, switch, slider, alert-dialog, sonner)
- `src/components/landing`, `src/components/app` — page sections, app shell, exercise runner
- `src/lib/api.ts` — typed API client (Bearer JWT in `localStorage`, 401 → `/auth`); `src/lib/mocks.ts` — fixtures; `src/lib/speech.ts` — Web Speech STT/TTS
- `src/i18n` — `kk.ts` (default) and `ru.ts`, `useI18n()` provider; language persisted in `localStorage`
- Design tokens (HSL variables, `shadow-soft`/`shadow-lift`, radius 1rem, Inter) live in `src/app/globals.css`

## Speech

STT uses the browser Web Speech API (`en-US`; Chrome/Edge/Safari). Where unsupported or permission is denied, the text input is the fallback. Replies are read with `speechSynthesis` (toggle in the tutor header).

## Contract notes / tolerated variations

- Lesson `score` sent to `/lessons/:id/complete` is accuracy as a percentage (0–100).
- Exercise `answer` may be the option text or an index; `pairs` may be `{left,right}`, `{en,kk}` or `[a,b]`; `fill` without `options` renders a text input. Optional `explanationKk` is shown when present.
- `/test/submit` `score` is treated as a correct-answer count, or a percentage if larger than the question count.
- Weekly `day` may be an ISO date or English weekday; labels are localized.
- The API has no plan/billing or level-progress fields: the plan card shows the Free tier, and the dashboard ring shows `lessonsCompleted / lessonsTotal`. Daily goal and reminder are per-device (`localStorage`).
- Vocabulary items may carry optional `emoji`, `ipa`, `ru` (not in the contract) which are rendered if present.
- `next.config.ts` sets `turbopack.root` to the workspace root (hoisted pnpm deps) and drops `cacheComponents` (all pages are client-rendered against the API).
