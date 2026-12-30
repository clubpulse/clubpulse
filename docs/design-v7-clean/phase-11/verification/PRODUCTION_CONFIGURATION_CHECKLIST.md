# Production configuration verification checklist (Phase 11, Stream D)

Read-only. **Nothing in this document was verified against production.** No production setting was read, changed or assumed. No Vercel or Supabase environment listing was attempted: no authorisation for production access was given in the brief or the workspace, and environment values are secrets or near-secrets in any case. Every row below is therefore **Unverified** until the owner records a result. Never paste values into a report; record only "set", "unset" or "exactly `true`".

Repository defaults are not production values. Flags in `src/lib/flags.ts` are "off unless exactly `true`", and `NEXT_PUBLIC_*` flags are inlined at build time (they reflect the environment at the build that produced the live deployment, not the dashboard today).

## How to verify (owner, with authorised access)
- Vercel dashboard, Project Settings, Environment Variables, Production environment only; or `vercel env ls production` (names only; do not run `vercel env pull` into a shared place).
- For build-time `NEXT_PUBLIC_*` flags, confirm the **current production deployment** was built after the last change (redeploy needed otherwise).
- For behaviour, use a test account on production only for read-only navigation; do not mutate data.
- Record: item, expected, observed (set / unset / `true`), date, who checked.

## 1. Net Lab and GVHMR
| Item | Where read | Expected for the current posture | Status |
| --- | --- | --- | --- |
| `NETLAB_GVHMR_ENABLED` | `src/lib/net-lab/contest/bodyspec.ts` `gvhmrAllowed` (needs exactly `true`) | Unset or not `true`. Direct reconstruction is not live. | Unverified |
| `NETLAB_GVHMR_USER_IDS` | same | Empty or unset. Comma-separated user ids; matching is case-insensitive. | Unverified |
| `NETLAB_GVHMR_DIR` | `netlab/netlab/gvhmr.py` (worker environment, not the website) | Unset on any hosted worker. The checkout and weights are on the owner's iMac only. | Unverified |
| `NETLAB_GVHMR_PYTHON` | `netlab/netlab/gvhmr.py` | Unset. | Unverified |
| `NEXT_PUBLIC_NETLAB_CONTEST_ENABLED` | `bodyspec.ts`, `src/lib/flags.ts` `netLabContestEnabled` | Not `true` unless the owner has released the contest. Also the second gate for GVHMR output. | Unverified |
| `NETLAB_REPORT`, `PRO_CLIP_FIXTURES`, `FAR_LANDMARKS` | `process.env` reads in `src` | Record state; none should enable synthetic or fixture data in production. | Unverified |
| Net Lab worker hosting | `netlab/` | Confirm whether a hosted worker exists at all and, if so, that it has no GVHMR checkout and no restricted weights. | Unverified |

Gate logic from code: GVHMR output requires `NETLAB_GVHMR_ENABLED=true` AND `NEXT_PUBLIC_NETLAB_CONTEST_ENABLED=true` AND the user id on `NETLAB_GVHMR_USER_IDS`. Any one missing means refused. Safe deserialisation of `hmr4d_results.pt` remains an outstanding requirement before any hosted path exists.

## 2. Community and role flags
| Item | Where | Notes | Status |
| --- | --- | --- | --- |
| `COMMUNITY_ENABLED` | `src/lib/community/service.ts` `communityOpen` | Website switch. | Unverified |
| `COMMUNITY_JUNIORS_ENABLED`, `COMMUNITY_JUNIOR_DMS`, `COMMUNITY_CROSSBAND_ENABLED` | community service | Junior and cross-band behaviour. The brief says leave unchanged. | Unverified |
| `EXPO_PUBLIC_COMMUNITY_ENABLED` | `expo/eas.json` sets `true` for three build profiles; `expo/PARITY.md` and `expo/RELEASE.md` say Community stays off until `COMMUNITY.md` and moderation are staffed | **Discrepancy in the repository.** It is read when the app is built, so it is a property of the shipped binary, not of Vercel. Needs the owner's decision (Stream B documents it). | Unverified; repository inconsistent |
| `UNDER_18_LOCK_ENABLED` | `src/lib/account/lock.ts` | Off unless exactly `true`. Governs every junior lock and the junior Wellness enforcement question. | Unverified |
| `COACH_CHAT_ENABLED`, `DOB_CONFIRMATION_REQUIRED`, `LAUNCH_SCORES_ENABLED`, `CLUB_DASHBOARD_ENABLED`, `CLUB_SELF_CHECKOUT`, `WARMUP_REWARDS_ENABLED` | `process.env` reads | Record state. | Unverified |
| `NEXT_PUBLIC_CLUB_TAB_ENABLED`, `NEXT_PUBLIC_FIXTURES_ENABLED`, `NEXT_PUBLIC_EXTRA_TABS_ENABLED`, `NEXT_PUBLIC_UMPIRE_ENABLED`, `NEXT_PUBLIC_VOLUNTEERS_ENABLED`, `NEXT_PUBLIC_RAFFLES_ENABLED`, `NEXT_PUBLIC_PAID_SCRATCH_CARDS_ENABLED`, `NEXT_PUBLIC_HIGHLIGHT_UPLOAD_ENABLED`, `NEXT_PUBLIC_ACTION_CHANGE_ENABLED`, `NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED` | `src/lib/flags.ts`, `src/lib/nav/menu.ts` | Build-time. Off at launch per code comments. | Unverified |
| `AWIN_DEALS_ENABLED`, `EXPO_PUBLIC_STORE_ENABLED` | `process.env` reads | Parked features; confirm not on. | Unverified |
| Access lists | `PLATFORM_ADMIN_USER_IDS`, `FREE_ACCESS_EMAILS` | Do not record values. Record only set or unset and that each list was reviewed by the owner. | Unverified |

## 3. Payment-related configuration (names only; never values)
| Item | Notes | Status |
| --- | --- | --- |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Confirm live-mode keys are in Production only and test keys elsewhere. Check which flows use Stripe versus Square (commercial register item 7). | Unverified |
| `SQUARE_ENVIRONMENT`, `SQUARE_LOCATION_ID`, `SQUARE_ACCESS_TOKEN`, `SQUARE_WEBHOOK_URL`, `SQUARE_WEBHOOK_SIGNATURE_KEY` | `SQUARE_ENVIRONMENT` should read `production` on Production. | Unverified |
| `TANGO_PLATFORM_NAME`, `TANGO_PLATFORM_KEY`, `TANGO_ACCOUNT_ID`, `TANGO_SANDBOX` | Gift cards. `TANGO_SANDBOX` must not be true on Production. | Unverified |
| `AWIN_*` | Affiliate; parked. | Unverified |
| `NEXT_PUBLIC_PLAYER_CHECKOUT` | Public by design; record state only. | Unverified |
| `COACH_PAYOUT_ENC_KEY`, `CRON_SECRET`, `XI_API_KEY`, `XI_WEBHOOK_SECRET`, `XI_API_BASE_URL` | Secrets. Confirm set only. | Unverified |
| `ANTHROPIC_API_KEY` | Do not expose or decrypt. Confirm set only. | Unverified |
| Public-env hygiene | `npm run check:public-env` fails on any `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` name that looks secret. Run it on the release candidate. | Run by Stream E |

## 4. Production font delivery
| Item | Finding from code | Status |
| --- | --- | --- |
| Web fonts | `src/app/layout.tsx` uses `next/font/google` for Inter and Barlow Condensed (weights 600, 700, 800). `next/font` downloads the files at build time and self-hosts them from the deployment, so no request to Google Fonts is made by visitors. | Code-verified; production behaviour Unverified |
| Check on the live site | In browser dev tools, Network, filter "font": requests should be to `/_next/static/media/*.woff2` on the site's own origin, none to `fonts.googleapis.com` or `fonts.gstatic.com`. Confirm `font-display` and that headings render in Barlow Condensed, not a fallback. | Unverified |
| Content-Security-Policy | Record the production CSP and confirm it permits same-origin fonts. | Unverified |
| Native | Only Barlow Condensed is bundled in the Expo app via `@expo-google-fonts`; Inter is a Stream B decision. | See Stream B |
| Build environment | Local audit builds used `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`, so local runs render a mocked font file. The production build must not set it. Confirm it is absent from Vercel environments. | Unverified |

## 5. Development preview exclusion
Code inspection (`src/app/dev-preview/layout.tsx`):
- The layout calls `notFound()` when `process.env.NODE_ENV === 'production'` or `process.env.VERCEL_ENV === 'production'`, and is `force-dynamic`. A Vercel preview deployment has `NODE_ENV=production` too, so previews also answer 404. Local `next dev` is the only place it renders.
- The check is in the layout, so both `/dev-preview` and `/dev-preview/[screen]` are covered. Both pages import only fixtures and existing components; the preview has no data access of its own.
- `src/proxy.ts`, `robots.ts` and `sitemap.ts` do not mention it. It is not in `PROTECTED_PATHS`, so a signed-out visitor to `/dev-preview` reaches the layout and gets the 404 page, not a sign-in redirect.
- Residual risks: (1) the screens' client code is part of the production bundle graph for that route (the route exists, answers 404 at runtime); (2) the 404 depends on environment variables set by the platform. Both are acceptable but should be confirmed with the check below.
- Build verification: see section 7.
- Live check (owner): request `/dev-preview` and `/dev-preview/coach-ai-empty?who=adult-player` on the production domain; both must return 404 and no preview banner text. Also confirm the preview routes do not appear in the sitemap.

## 6. Other items to record
- Supabase project id is the production one and no staging identifier appears in product copy (standing rule).
- Cron: `vercel.json` schedules `/api/cron/safeguarding-alerts` every minute; confirm it runs and is authenticated with `CRON_SECRET`.
- Rate limiting is applied in `src/proxy.ts`; confirm its backing store is configured on Production.
- Turnstile: `TURNSTILE_SECRET_KEY` set; `NEXT_PUBLIC_TURNSTILE_SITE_KEY` public.
- Migration history: `supabase/MIGRATIONS.md` says the recorded history is behind the files; do not run `db push` on production.

## 7. Local production-build check
Run on 29 December 2026 against `3c780950` plus the work tree, in the workspace, with dummy Supabase values and the local font mock. This is a build of the code, not of the production deployment.

1. `next build --webpack` in the repository: **compiled successfully (85 s) but failed at the type-check step.** Two errors from Next's generated route types: `src/app/api/chat/coach/route.ts` exports `coachChatOpen`, and `src/app/api/xi/webhook/route.ts` exports `signatureMatches`. A Next.js route module may export only route handlers and config; other exports fail the build's route-type validation. `npx tsc --noEmit` does not catch this (it is clean). Both files were last changed in `0e0215cf` (26 December, The XI integration) and `acdbb2a6`, before Phase 07; Phase 07 to 11 did not touch them. **I did not test earlier commits, so I cannot say when it started or whether the live site builds from a different commit.** Vercel's build log for the current production deployment must be checked. If the production build uses this code it fails, which would make this a release blocker. The fix (move the two helpers to `src/lib`, update `src/__tests__/xi.webhook.test.ts` which imports `signatureMatches` from the route) is a functional change and is **not made here**. Proposed to Stream C and the owner.
2. To check the rest, I built a throwaway copy of the tracked sources in `/tmp` with those two `export` keywords removed and `typescript.ignoreBuildErrors` on. The repository was not changed. That build completed.
3. `npm run check:build-output` on the copy: "no browser source maps, 49 large client bundles look minified".
4. `next start` on the copy, requests with `curl`:
   - `/dev-preview`, `/dev-preview/coach-ai-empty?who=adult-player`, `/dev-preview/nonexistent`: HTTP **404**. No visible preview banner text in any response.
   - `/`, `/sitemap.xml`, `/robots.txt`: 200; no `dev-preview` entry in the sitemap.
   - **Finding (Low):** the 404 body for `/dev-preview/<screen>` still contains the serialised preview component (its fixture props, for example the string "Synthetic fixture: Coach AI, empty") in the streamed payload, because the page renders alongside the layout's `notFound()`. The content is synthetic fixture data only, no real data, no data access, and no banner appears. The statement "does not exist in production" is therefore true of the status code and the visible page, not of the response body. If a clean 404 is wanted, guard the page itself or the route in `src/proxy.ts` as well. Not changed.
   - Both routes are listed as dynamic (`ƒ`) in the build output.
5. Fonts in that build: four self-hosted `.woff2` files under `/_next/static/media/`, no `fonts.googleapis.com` or `fonts.gstatic.com` in the home page HTML. The files in this build are the local mock, so file contents prove nothing about the real fonts; the structure (self-hosted, same origin) is the finding. The Content-Security-Policy is **Report-Only** (header `Content-Security-Policy-Report-Only`), not enforcing; its `style-src` and `font-src` still list Google font hosts that the build does not use. `X-Frame-Options: DENY` and an HSTS header are sent.
6. Not done: no check of the real production deployment, its headers, its environment, or Vercel logs.
