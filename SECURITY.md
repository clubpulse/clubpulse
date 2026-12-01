# Security

## Reporting a vulnerability

Please report it privately. Do not open a public issue or pull request.

- Use GitHub's **Report a vulnerability** button under this repository's Security tab (private vulnerability reporting), or
- email **hello@shiftup.club** with the subject "Security", and say what you found, how to reproduce it, and what it could expose.

We will acknowledge a report within three working days. Please give us reasonable time to fix the problem before telling anyone else, and do not access or change other people's data while testing. Players include children, so never test with real junior accounts.

## What not to put in the repository

No keys, tokens, passwords or database dumps in code, tests, fixtures, seed data, issues or pull requests. Use the variable **name** only. A secret scan runs on every pull request and blocks the merge if it finds one. If a value is safe to commit (the Supabase publishable key in the Expo build profiles is), it is allowed by name in `.gitleaks.toml`, and nothing else is.

## Rotating keys

If a key may have been exposed, rotate it first and investigate after. These are the names (never the values) of the secrets the app uses and where each one is changed:

| Variable | Rotate in |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase dashboard, Project Settings, API keys (also check the publishable key if the project was exposed) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase dashboard, API keys. Public by design, but rotate if abused, then rebuild the Expo app (it is set in `expo/eas.json`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe dashboard, Developers, API keys and Webhooks (roll the signing secret) |
| `ANTHROPIC_API_KEY` | Anthropic Console, API keys |
| `RESEND_API_KEY` | Resend dashboard, API keys |
| `AWIN_WEBHOOK_SECRET` | Awin dashboard, postback URL token (update the URL there too) |
| `TANGO_PLATFORM_KEY` | Tango dashboard |
| `PLAYCRICKET_API_TOKEN` | Play-Cricket API admin |
| `TURNSTILE_SECRET_KEY` | Cloudflare dashboard, Turnstile widget |
| `CRON_SECRET`, `XI_API_KEY` | Generate a new random value |

Steps, for each: create the new key, set it in **Vercel → Project → Settings → Environment Variables** for the right environment, redeploy, confirm the app works, then revoke the old key. For the Supabase service-role key and Stripe keys, also review the provider's logs for use you do not recognise since the exposure.

## What is already in place

Row Level Security on every table, private storage for player video with short-lived signed links, server-side checks on every route, rate limiting and a captcha on public entry points, security headers, and dependency and secret scanning in CI. See `supabase/RLS_INVENTORY.md` for the database access rules once that file is merged.

Supabase Auth captcha is project-wide. The website passes a Turnstile token on sign-in, sign-up and password reset. The Expo app does the same when it is built with `EXPO_PUBLIC_TURNSTILE_SITE_KEY` (a public site key, not the secret). Leave captcha protection off in the Supabase dashboard until that app build is the one people use. See `expo/RELEASE.md`.
