# Stacked PR merge sequence

Do not merge or deploy any PR from this document without owner approval.

| PR | Branch | Base | Content |
|---|---|---|---|
| #378 | Phase 1 | main | Homepage and shared shell |
| #379 | `design/shiftup-v7-phase-2` | Phase 1 branch | Four pillars |
| #380 | `design/shiftup-v7-phase-3` | `design/shiftup-v7-phase-2` | Remaining public pages |
| #377 | independent | main | Unrelated; merge on its own schedule |

## Order and checks
1. **Merge #378 into main.** Then retarget #379 to `main` (GitHub normally does this automatically when the base branch is deleted; otherwise change the base). Wait for CI on #379 against its new base and confirm the diff shows Phase 2 only.
2. **Merge #379.** Retarget #380 to `main`. Wait for CI; confirm the diff is Phase 3 only and no Phase 1 or 2 file shows as changed. Resolve conflicts by rebasing onto main, not by merge commits, so history stays readable.
3. **Merge #380.** Confirm CI on main (the normal production build with type validation) before any deployment decision.
4. After each merge: check the Vercel preview, run the homepage, pillar and public-page smoke pass (one main, one h1, no console errors), and confirm no feature flag or environment change was bundled.
5. Do not use "squash" on a PR that has dependants unless the dependants are rebased afterwards (`git rebase --onto main <old-base> <branch>`), otherwise they carry duplicate commits.
6. The cleanup commit in `LEGACY_COMPONENTS_INVENTORY.md` follows #380, as its own PR.
7. Phase 4 audit branch is docs only and can merge at any point after #380.
