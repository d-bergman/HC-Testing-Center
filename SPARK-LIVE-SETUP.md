# Spark Live Cutover

The current build runs on Spark. Do not use the previous Functions deployment
checklist for this release. No Cloud Functions deployment or Blaze billing is
needed.

## Current Cutover Status - December 3, 2026

- Production RTDB rules were published with the owner's explicit confirmation
  that interruption of old dashboard tabs was accepted. A console reload and
  complete editor-text comparison verified the published file matches
  `database.spark.rules.json` exactly.
- Previous production rules are backed up locally at
  `.local/production-rtdb-rules-before-3.0.0-2026-12-03.json`.
- No production timer, session, history or account records were modified during
  rule publication. Saved timers and their end times remain unchanged.
- The owner subsequently approved production profile setup and migration.
  Exported the full database to `.local/production-before-3.0.0-2026-12-03.json`,
  validated a fresh export still matched, then atomically applied the prepared
  multi-path update through the authenticated Firebase CLI during the frozen
  cutover. This was the CLI fallback, not the Admin SDK transaction path.
- Verified the 4 legacy timers and 25 legacy sessions remain byte-for-byte equal
  as parsed records, along with history and reference collections. The 29-seat
  workspace exactly matches the validated migration plan. All 8 approved RTDB
  profiles are present, including Darren Developer and TC Manager. Auth accounts
  and passwords were not modified.
- Private cutover patch and before/after exports remain in `.local`, ignored by
  Git. Old unauthenticated tabs are denied database access; reload into the new
  site and sign in after frontend deployment.
- Local verification: 61 automated tests passed, including all-role emulator
  checks and a real isolated migration dry-run/apply/repeat rehearsal. Chrome
  verified simultaneous alarm handoff, priority over profile settings and draft
  preservation. Check the deployment result and production sign-in after pushing.

## Files

Feedback is stored under `feedback/<employee UID>/<submission ID>`. The included
Spark rules allow staff to submit and read only their own reports; Manager and
Developer can read all reports and update review status/response, but cannot
rewrite the original report or delete it. No Functions or extra migration is
required for this initially empty branch. Do not grant a broad root read/write.

- Publish `database.spark.rules.json` as the complete Realtime Database rules.
  `database.rules.json` is an identical copy used by the default Firebase config.
- `firebase-users.production.json` contains the eight approved UID profiles,
  matched against the existing Firebase Authentication accounts. Import it ONLY
  at the `users` child in RTDB, never over the database root. Merge with any
  unrelated existing profiles rather than discarding them.
- `scripts/production-staff.json` preserves the approved names and roles.
- `scripts/bootstrap-staff.mjs` can instead verify Auth emails and prepare profiles
  with Admin SDK credentials; it is dry-run unless `--apply` is specified.
- `scripts/migrate-spark.mjs` prepares the new atomic seat workspace, preserving
  timers, sessions, history and legacy collections for rollback. It saves a full
  JSON backup and defaults to dry-run.

Roles: Darren Developer; Joe and TC Manager; Yuliia, Jae, Anita, Janette and Dani
Regular. Assign Elevated later through Firebase Console if desired. The TC
account's RTDB name is TC and its email is testing@harpercollege.edu.

For immediate removal of access, set `users/<uid>/active` to false in RTDB,
then disable the Auth account. Disabling only the Auth account can leave an
already-issued session usable until its token is refreshed.

Shared passwords weaken separation between these individual identities. Keep
passwords out of notices and source, and move to individual passwords when ready.

## Coordinated Release Order

1. Verify the saved Auth accounts and Email/Password provider. Verify
   `d-bergman.github.io` is in Auth's authorized domains. The production web config
   has been read from this project's console; it is separate from local demo data.
2. Export the live RTDB JSON and save its existing rules. Freeze staff data entry
   and close old dashboard/extension tabs for the cutover.
3. Add/import the approved `users` profiles without changing Auth passwords.
4. Prepare the seat workspace using an approved Firebase Admin credential outside
   this repo. Run the migration first without `--apply` and inspect its report:

   ```powershell
   node scripts/migrate-spark.mjs --project hc-testing-center
   node scripts/migrate-spark.mjs --project hc-testing-center --apply
   ```

   It moves the operational view into `workspace/seats` while retaining legacy
   root timers and seatStatuses unchanged. Legacy clients and new clients must
   not operate simultaneously. A manually prepared equivalent JSON workspace is
   possible, but do not publish these rules before that data exists.

   Preflight rejects duplicate/noncanonical seats, invalid timer timing or
   instructor data, invalid session types, and conflicting creation metrics.
   Apply uses a compare-and-retry database transaction: if the relevant source
   data changed since its backup, migration aborts instead of copying stale seats.
   Presence-only heartbeats do not invalidate the comparison. Never bypass a
   failed preflight merely to complete the release; review the affected record.
5. Publish `database.spark.rules.json` using the RTDB Rules editor, or run:

   ```powershell
   firebase deploy --project hc-testing-center --only database
   ```

6. Publish the approved frontend and reload all workstations. Update the Chrome
   extension package on the alarm workstation. No site push has been made yet.
7. Test normal and Manager logins, TC's display name, concurrent seat claims,
   timer/session operations, history, announcements, alarms, pop-out, employee
   controls being disabled, Action Log paging and Staff metrics.

## Rollback Checklist

1. Stop staff entry and close all dashboard, pop-out and old extension tabs.
   Export the current database and save the currently published rules first.
2. If no 3.0.0 operational writes have happened, the retained legacy `timers` and
   `seatStatuses` collections still describe the cutover snapshot. Verify them
   against the pre-migration export before restoring the old frontend and rules.
3. If anyone used 3.0.0, do NOT roll back to stale legacy collections or blindly
   import the old root backup. Rebuild legacy timers/sessions from the latest
   `workspace/seats` snapshot first, preserving each record's ID and timing.
   Retain current history, feedback, staff creation ledger, profiles and pending
   outbox deliveries. Complete pending deliveries before disabling the new API.
4. Restore the approved previous frontend/extension and its saved rules as one
   coordinated cutover, then refresh every workstation and verify seat counts,
   alarms and timer end times. Legacy rules may restore unauthenticated access;
   have that security tradeoff explicitly approved before publishing them.

## Retention and Offline Delivery

Staff metrics now read the immutable `staffCreations` ledger rather than detailed
Action Log entries. Keep the ledger if detailed logs are later pruned. No pruning
is enabled. Operational history/log deliveries use a durable `workspace/outbox`
and retry while the originating employee is signed in. Do not manually delete
pending outbox entries. These are client-originated activity records, not a
server-trusted anti-tampering audit system; Blaze can provide stronger attribution.

## Saved Blaze Version

Verified source backup (990 files):
`../HC-Testing-Center-backups/3.0.0-blaze-preserved-2026-12-03`

The current repo also retains `functions/`, `api-functions.js`,
`database.blaze.rules.json`, `firebase.blaze.json` and the previous setup notes.
Do not merely flip a flag to restore Blaze: the seat workspace and creation ledger
must be migrated back or the Functions API adapted before a future switch.
Restore or adapt deliberately, preserving newly created Spark data.
