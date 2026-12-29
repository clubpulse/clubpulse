# RC1 production build results

Stream RC1-A. Base commit `98b77c8e`. Helper relocation commit `28afd800`.

## Cause

Next.js generates route type checks that allow only HTTP handlers and route configuration exports from a `route.ts` module. Two routes exported helpers, which failed the type-check stage of `next build`:

- `src/app/api/chat/coach/route.ts` exported `coachChatOpen`.
- `src/app/api/xi/webhook/route.ts` exported `signatureMatches`.

Both exports were present on `origin/main` before Phase 11 (added in `0e0215cf` and `acdbb2a6`).

## Correction (isolated, owner-approved)

- `coachChatOpen` moved unchanged to `src/lib/chat/coach-chat-flag.ts`.
- `signatureMatches` moved unchanged to `src/lib/xi/webhook-signature.ts` (same HMAC-SHA256 and `timingSafeEqual` implementation).
- Both routes import the helpers. Signatures, implementation, authentication and error handling are unchanged. `src/__tests__/xi.webhook.test.ts` now imports from the new module.

## Results (local, dummy environment, webpack build)

| Check | Result |
| --- | --- |
| `next build --webpack` | Exit 0, "Compiled successfully", repeated three times through RC1-A (final after all accessibility edits) |
| `npx tsc --noEmit` | Clean |
| `xi.webhook` and `api.launch-tabs` tests | Pass (9 and 4) |
| `/dev-preview`, `/dev-preview/anything`, `/dev-preview/clubs` under `next start` | 404 (verified in the built output) |
| `.map` files in `.next` | 0 |
| Fonts | Self-hosted `/_next/static/media/*.woff2` |

## Limits of this evidence

- Built with a mocked Google Fonts response and dummy Supabase values, so font file contents and any environment-dependent behaviour were not exercised.
- Not a Vercel build. No Vercel deployment logs or production configuration were read.
- Webpack bundler used because that is the configuration that was exercised. Turbopack was not tested.
