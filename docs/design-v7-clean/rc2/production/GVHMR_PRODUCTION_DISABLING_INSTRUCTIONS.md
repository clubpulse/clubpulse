# Production GVHMR: disabling instructions (owner approval required)

Status: instructions only. Nothing in Vercel, Supabase or any Net Lab service was changed, restarted or redeployed while preparing this document. No environment value was decrypted and no allowlisted user identifier is recorded here. Do not run these steps until you have given explicit approval.

## 1. What the code actually does

Source: `src/lib/net-lab/contest/bodyspec.ts` (`gvhmrAllowed`), called only from `src/lib/net-lab/service.ts` (`analyseBall`).

GVHMR body motion is requested only when all of the following are true:

1. A user id is present.
2. `NETLAB_GVHMR_ENABLED` is exactly the string `true` (strict comparison; case-sensitive; `TRUE`, `1`, `yes`, `true ` with a trailing space and an empty or unset value are all treated as off).
3. `NEXT_PUBLIC_NETLAB_CONTEST_ENABLED` is exactly `true`.
4. The user id appears (case-insensitively, after trimming) in the comma-separated `NETLAB_GVHMR_USER_IDS`.

If any condition fails, `wantBody` is false, the request to the tracker omits `wantBody`, and the response carries neither `body` nor `keys`. The allowlist is consulted only after the enabled and contest checks pass, so it is not read when the flag is off. Nothing else in `src` enables the path (`gvhmrAllowed` has one call site).

Separate Net Lab service (`netlab/netlab/gvhmr.py`, `netlab/netlab/api.py`): GVHMR runs only when a request carries `body=true` and `NETLAB_GVHMR_DIR` points at a checkout containing `tools/demo/demo.py`. If the directory variable is unset (or the checkout is missing), `run_gvhmr` returns nothing and the API returns `body: null`. The website never sends `body=true` unless `gvhmrAllowed` passed.

Read-only inspection earlier in this release (keys and types only): on the Vercel project, `NETLAB_GVHMR_ENABLED` exists in production, encrypted (value not verified); `NETLAB_GVHMR_USER_IDS` exists in production and is non-empty, encrypted; `NETLAB_GVHMR_DIR` is absent from Vercel (correct: it belongs to the separate Net Lab server, not Vercel). The state of any separate Net Lab server's environment has not been inspected and is not available from this workspace.

## 2. Guaranteed-off target state

Layer 1 (sufficient on its own): in Vercel, Production environment only,

- `NETLAB_GVHMR_ENABLED`: remove the variable (preferred) or set it to `false`.

Layer 2 (belt and braces, recommended): clear the allowlist.

- `NETLAB_GVHMR_USER_IDS`: remove the variable (preferred) or set it to an empty value. An unset or empty value means an empty list, so no user matches.

Layer 3 (optional, defence in depth): `NEXT_PUBLIC_NETLAB_CONTEST_ENABLED` is also a precondition. Do not change it as part of this task: it governs the whole Net Lab contest surface and is out of scope unless you decide otherwise.

Separate Net Lab server (only if one exists and is reachable by the website via `NET_LAB_TRACKER_URL`): on that machine unset `NETLAB_GVHMR_DIR` (and `NETLAB_GVHMR_PYTHON`) in its service environment or unit file, then restart that service. This is only a second lock; the website-side flag already stops requests with `body=true`.

Preferred approach is removal rather than setting a value, because removal cannot be mistyped into an accidentally valid `true`.

## 3. Owner steps: Vercel dashboard

Scope: project `prj_QCtKVmXwjL6k7pU16zW1AKChph1Q`, team `team_MXWi7Nj4D3YSIBnrYrekGtPF`, environment Production. Check Preview and Development separately; the earlier inspection did not list a Preview or Development value for these two variables, so confirm and leave them alone unless they exist.

1. Project, Settings, Environment Variables. Filter by `NETLAB_GVHMR`.
2. For each of `NETLAB_GVHMR_ENABLED` and `NETLAB_GVHMR_USER_IDS`: open the row, and if it is scoped to Production together with other environments, edit and untick Production (do not delete values other environments rely on) or delete the row if Production is its only scope.
3. Copy the allowlist value somewhere private first only if you may want to restore it. Do not paste it into chat, tickets or the repository.
4. Trigger a new Production deployment (see section 5). Environment variable edits do not change running deployments.

## 4. Owner steps: Vercel CLI (alternative)

```
vercel link --project <PROJECT_NAME> --scope <TEAM_SLUG>
vercel env ls production | grep NETLAB_GVHMR
vercel env rm NETLAB_GVHMR_ENABLED production
vercel env rm NETLAB_GVHMR_USER_IDS production
vercel env ls production | grep NETLAB_GVHMR      # expect no rows
```

Do not run `vercel env pull` against production unless you accept that the values will be written in plain text to a local file.

## 5. Redeploy

Yes, a redeploy is required. Vercel snapshots environment variables into each deployment at build time; a changed or removed variable affects only deployments created afterwards. Either push through your normal approved release, or redeploy the current production deployment from the dashboard (Deployments, the three-dot menu, Redeploy, leaving "use existing build cache" ticked is fine because these variables are read at runtime). Until the new deployment is promoted, the old configuration remains live.

## 6. Verifying the effective configuration without exposing values

1. `vercel env ls production` shows neither variable (names and environments only; values are not printed).
2. Confirm the live deployment's creation time is later than the change (Deployments list, or `vercel ls`).
3. Behavioural check with an account that was previously on the allowlist (owner only, your own test account): run a Net Lab analysis for one ball and confirm the response contains no `body` and no `keys` and that the replay uses the pose-based placement. On a deployment where the flags are off this is the expected result for everyone.
4. If a separate Net Lab server exists: confirm in its logs that no `POST /analyse` arrives with `body=true` after the redeploy.
5. Record the date, the deployment URL and who verified in the release log. Do not record the allowlisted identifiers.

## 7. Safe recovery

- If the change causes an unrelated problem: the variables only influence GVHMR output for allowlisted people, so a regression elsewhere is unlikely. Roll back by promoting the previous deployment from the Vercel dashboard (Deployments, previous production deployment, Promote). This restores the earlier environment snapshot instantly, including the old GVHMR flags, so re-disable afterwards through a corrected deployment.
- To re-enable intentionally later: re-add `NETLAB_GVHMR_ENABLED=true` and the allowlist from your private copy, and redeploy. GVHMR use in production also needs the separate Net Lab server to have an approved installation and licence conditions recorded (Phase 10D prerequisites); production activation is not authorised in this release.
- Keep `NET_LAB_PACE_STORED` disabled in production; it is unrelated and must stay off.

## 8. Open items for the owner

- Confirm the real value of `NETLAB_GVHMR_ENABLED` (it is encrypted and was never read): if it is already not exactly `true`, the feature is already off, and removing the allowlist is still advised.
- Say whether a separate Net Lab server is deployed anywhere (the website only needs `NET_LAB_TRACKER_URL`, `NET_LAB_TRACKER_KEY`, `NET_LAB_POSE_URL`). Its environment cannot be inspected from this workspace.
- Approve the steps above explicitly before anything is changed.
