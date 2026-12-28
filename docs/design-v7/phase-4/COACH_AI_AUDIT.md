# Coach AI audit

Audit only. Prompts, models and entitlements were not changed; editorial issues are recorded for Phase 7.

Sources: `app/(dashboard)/companion/page.tsx`, `components/companion/{ChatWindow,ChatMessage,ChatInput}.tsx`, `app/api/ai/companion/route.ts`, `lib/ai/companion.ts`, `lib/billing/access*.ts`.

## Entry points

`/companion` (the nav "Ask Coach AI"), the Home Today row (always shown, always links to `/companion`), result pages for the coaching read, and the phone app (`ask-coach.tsx`, `coach-chat.tsx`).

## Interface (verified)

Header text "Personal cricket coaching based on your stats". Empty state "Ask anything about your game, fitness or Scores." and three starter chips: "How can I score more runs this season?", "Give me a 20-minute net session for bowlers", "What should I eat before a match?". A "New chat" button, 44 px chips, the latest conversation resumes. Messages are plain text with `whiteSpace: pre-wrap`. There is **no label on assistant messages saying they are AI-written**, and no disclaimer near the input (S).

## Gates and errors

- Server: signed in, `refuseIfLocked`, rate limit, then `getPaidAccess`; if not allowed returns 402 with `PAID_FEATURE_MESSAGE`. Paid access is a binary gate: a live plan, platform admin, `FREE_ACCESS_EMAILS`, staff of a paying club, or everything open while payments are off (cross-reference COMMERCIAL_READINESS_REGISTER).
- Client: failure shows a toast with the server message or "The coach is unavailable right now". The page does not explain before the first message that a plan is needed; the player finds out on send. P1.

## Data used

The model context contains up to 8 recent activity items, wallet balances, streak info and the five latest analysis results (type, date, mode, hand, overall score, speed_kph, swing_px, coaching paragraph). History sent to the model is the last 20 messages. Analysis-based answers therefore cover only the latest five analyses.

## System prompt (reviewed, not edited)

States: ground answers in the stats; never invent scores, wickets or fixtures; short answers; British English; "You are not a doctor. For injuries or pain, suggest seeing a physio or GP."; stay on cricket, fitness and using SHIFTUP.

## Findings

| ID | Sev | Finding |
|---|---|---|
| P4-57 | P1 | No AI disclosure label on replies and no safety line in the interface. Add "AI coach. Not medical advice." near the input (copy, S). |
| P4-58 | P1 | Plan requirement is revealed only after sending. Show the state on entry. Depends on the commercial decision. |
| P4-59 | P1 | Prompt text says "500 Scores = £1" but the Scores rate conflicts elsewhere (100 vs 500 per £; see `SCORES_CONVERSION_AUDIT.md`). Phase 7 prompt edit once the rate is decided. |
| P4-60 | P2 | Starter "What should I eat before a match?" invites diet advice; the companion prompt has no diet guardrail (the plan generator has one). Phase 7. |
| P4-61 | P2 | The Home row always shows even if the coach is gated. |
| P4-62 | P2 | `/companion` has no `h1` in `ChatWindow`; heading structure unverified. |
| P4-63 | P2 | Juniors: whether juniors may use the AI coach is not stated anywhere in the files read; only `refuseIfLocked` applies. Owner decision. |
