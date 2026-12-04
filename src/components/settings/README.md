# Muhammad Husnain: Profile settings

Implements the Settings task in `PLAN.md`: view the account email and edit full name, current semester, and time zone. Saving calls `PUT /api/profile`, then refreshes the auth profile so the header name and initials update. The semester is optional; clearing it stores `null`. Existing valid time zones outside the US choices are preserved.

The endpoint derives the profile ID from `auth.getUser()`. It ignores client-supplied IDs, email, and other profile fields. Validation runs on both the form and server. No packages, database changes, or shared auth changes are required.

## Automated checks

With dependencies installed and Node.js 22 or newer:

```bash
node --test src/components/settings/profile.test.cjs
npx tsc --noEmit
npm run build
```

The tests exercise validation and the real API handler with mocked authentication and database access, including unauthorized requests, malformed JSON, attempts to change another account, missing profiles, and database errors. They do not replace a connected Supabase test.

## Connected acceptance checks

1. Configure the team's Supabase environment, run `npm run dev`, and sign in.
2. Open Settings from the sidebar. Confirm saved profile values appear and email is read-only.
3. Change the name, semester, and time zone, then save. Confirm the success message and header initials.
4. Reload `/settings` and confirm all changes persist. Clear the semester and confirm it stays blank after saving and reloading.
5. Sign out and visit `/settings`. Confirm redirection to `/login?redirect=%2Fsettings`.
6. With two test accounts, send account A's authenticated PUT request with account B's ID and a different email in its JSON body. Confirm only A's three editable fields change and B remains unchanged.
7. Check the form on a narrow viewport and with the keyboard. Disconnect the network before saving and confirm an error appears while entered values remain available for retry.

## Verification in this workspace

All seven API and validation tests passed using a locally cached TypeScript transpiler. Syntax checks passed for all six application files added or changed. `git diff --check` passed. Full type checking could not start because installed dependency types for Node and ESTree are missing.

The clone has no configured `.env.local`. Dependency installation is blocked by network access and npm also reports existing lockfile inconsistencies involving `@emnapi` dependencies. The required Next.js 16.4.3 bundled guides are absent and that package is not available in the local cache. Full type checking, production build, browser checks, and connected acceptance checks require the normal team environment. No dependency versions or lockfile contents were changed.

## AI assistance

Codex assisted with repository inspection, implementing the profile form and endpoint, navigation and route protection, and writing automated checks. Muhammad Husnain should review the implementation and perform the connected acceptance checks before presenting this contribution.
