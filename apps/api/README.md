# SpeakQaz AI - API

NestJS 12 + Prisma 7 + PostgreSQL. JWT auth, cost-controlled AI tutor (rules -> cache -> LLM), plans, leagues, friends, referrals, teacher panel, admin and analytics.

## Run

```bash
# from /home/sk/kemel/app
docker compose up -d db            # Postgres on host port 5435 (5433 was taken on this machine)

cd apps/api
cp .env.example .env               # then fill in secrets
pnpm install
npx prisma generate
npx prisma migrate deploy          # or: pnpm db:migrate
pnpm db:seed                       # lessons, placement questions, demo user, + teacher/admin/class (seed-users.ts)
npx nest build && node dist/main.js    # or: pnpm start:dev
```

API: http://localhost:4000 - Swagger: http://localhost:4000/docs - Health: GET /health (`ai: "mock" | "anthropic"`).

Demo logins: student `demo@speakqaz.kz` / `demo12345`, teacher `teacher@speakqaz.kz` / `teacher12345` (class join code `DEMO3A`), admin `admin@speakqaz.kz` / `admin12345`.
(`prisma db seed` runs `seed.ts` then `seed-users.ts`, configured in prisma.config.ts. `npx tsx prisma/seed-users.ts` can be run alone and is idempotent.)

## Env vars (apps/api/.env)

| Var | Default | Purpose |
| --- | --- | --- |
| DATABASE_URL | postgresql://speakqaz:speakqaz@localhost:5435/speakqaz | Postgres |
| JWT_SECRET | dev value | JWT signing secret (change in prod) |
| PORT | 4000 | HTTP port |
| CORS_ORIGIN | http://localhost:3000 | comma-separated allowed origins |
| AI_PROVIDER | anthropic if a key is set, else mock | `anthropic` \| `openai-compatible` \| `mock` |
| AI_API_KEY / ANTHROPIC_API_KEY | empty | provider key; none = mock (zero LLM cost) |
| AI_MODEL | claude-haiku-5-5 | model id (for openai-compatible default `gpt-4o-mini`) |
| AI_BASE_URL | - | openai-compatible base URL, e.g. `https://api.deepseek.com/v1` |
| AI_MAX_OUTPUT_TOKENS | 350 | max_tokens for tutor JSON replies |
| AI_PRICE_IN_PER_MTOK / AI_PRICE_OUT_PER_MTOK | 1 / 5 | USD per million tokens, used for `estCostUsd` (set to your model's real price) |
| AI_DAILY_BUDGET_USD | 0 (off) | global daily kill-switch: once today's estimated spend reaches it, only rules/mock are used |
| AI_RULE_CLEAN_MAX_WORDS | 5 | clean sentences up to this many words are answered by rules without the LLM |
| FREE_TUTOR_MSGS_PER_DAY / PRO_TUTOR_MSGS_PER_DAY | 15 / 200 | per-user daily tutor quota (resets at server-local midnight) |
| REFERRAL_PRO_DAYS | 7 | Pro days each side gets per referral |
| THROTTLE_AUTH_PER_MIN / THROTTLE_TUTOR_PER_MIN / THROTTLE_DEFAULT_PER_MIN | 10 / 30 / 120 | per-IP rate limits |
| NODE_ENV | - | `production` requires a non-default JWT_SECRET |

Env is validated at startup (bad values abort boot).

## AI cost pipeline (tutor messages)

1. Daily quota check (429 `{code:'QUOTA',resetAt,limit}`).
2. Rule-based checker (`src/tutor/rules.ts`: missing copula, 3rd-person -s, articles, `I am agree`, plurals, SOV order, `want to`, do-support, past markers...) with Kazakh explanations. A correction, a non-English message, or a short clean sentence is answered with a canned topic follow-up and NO LLM call (`source: "rule"`).
3. Cache (`AiCache`, key = sha256(provider+model+kind+normalized(level|topic|text))) -> `source: "cache"`.
4. LLM with a short prompt and small max_tokens, JSON output, then cached -> `source: "llm"`.
Every turn writes an `AiUsage` row (provider, model, tokens, estCostUsd, cacheHit, ruleHit). If the provider is mock, the budget is exhausted or the call fails, the rule turn is used. Pronunciation LLM feedback and LLM report summaries are Pro-only; everyone else gets Levenshtein scoring / template summaries.

## Endpoints added (all JSON, bearer auth unless noted)

- `GET /me` now also returns `role, plan ('free'|'pro', effective), proUntil, weeklyGoalMin, referralCode`. `GET /me/quota` -> `{used,limit,resetAt,plan}`. `PUT /me/goal {weeklyGoalMin}`.
- `POST /tutor/sessions/:id/messages` response adds `source: 'rule'|'cache'|'llm'`; 429 `{statusCode,code:'QUOTA',message,resetAt,limit,plan}` when over quota.
- `PUT /lessons/:id/progress {stepIndex, answers?}`; `GET /lessons/:id` includes `resume: {stepIndex,answers,updatedAt}|null`; cleared by `POST /lessons/:id/complete`.
- `GET /leagues/current` (tiers Bronze, Silver, Gold, Sapphire, Ruby, Diamond; ~30 per bucket; top 5 promote / bottom 5 demote, cron Sunday 23:55 server time).
- Friends: `POST /friends/request {email|code}`, `POST /friends/:id/accept`, `DELETE /friends/:id`, `GET /friends` -> `{friends,incoming,outgoing}`, `GET /leaderboard/friends`. The friend code is the user's `referralCode`.
- Referrals: `POST /referrals/redeem {code}`, `GET /referrals/me`; `POST /auth/register` accepts optional `referralCode` (a bad code never blocks signup; response gets `referral:{ok,...}`).
- Plans: `GET /plans`, `POST /plans/checkout` (stub: `status:'unavailable'`; `PaymentProvider` interface in `src/plans/payment.provider.ts`, no Kaspi).
- Classes: `POST /classes {name}` (teacher/admin), `POST /classes/join {code}` (any user), `GET /classes`, `GET /classes/:id` (roster), `GET /classes/:id/summary`.
- Analytics: `POST /events {name,props}` (auth optional, whitelisted names), server emits signup, login, lesson_start, lesson_complete, placement_complete, tutor_message, quota_hit, referral_redeem, friend_*, class_join, goal_set.
- Admin (role=admin): `POST/PUT/DELETE /admin/lessons[/:id]` (exercise JSON validated: choice/fill/match), `GET/POST/PUT/DELETE /admin/questions[/:id]`, `GET /admin/users?q=`, `POST /admin/users/:id/grant-pro {days=30}`, `POST /admin/users/:id/role {role}`, `GET /admin/usage?days=`, `GET /admin/metrics?days=`, `POST /admin/leagues/close`.
- Errors everywhere: `{statusCode, code, error, message, ...extra}`. Auth routes are rate limited (429 `code:'RATE_LIMIT'`).

## Notes

- Levels by XP: A1 0, A2 150, B1 400, B2 800 (XP never lowers the level; the placement test sets it directly).
- Lesson XP = 10 + round(score/5). Streak: +1 if last active yesterday, reset to 1 if older, unchanged same day.
- Lesson ids are slugs (`greetings`, `family`, ...). A lesson is open if its order <= highest completed order + 1, or it is within the user's placement level; completing a locked lesson returns 400.
- Exercises: `choice`/`fill` have `options` and string `answer`; `match` has `pairs: [{left,right}]` and `answer` as a `{left: right}` map.
- Test submit `answer` may be the option text or its index.
- LLM calls validate JSON with one repair retry; with no key everything runs on rules/templates.
