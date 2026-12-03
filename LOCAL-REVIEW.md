# Local Review and Release Builds

CURRENT MODE: Spark. See `SPARK-LIVE-SETUP.md`. The Functions-specific production
gate below is archived planning material. The current dev launcher starts Auth
and RTDB emulators only, and the browser never calls the Functions endpoint.

Local review uses emulators, separate from the deployed production dashboard.
See `SPARK-LIVE-SETUP.md` for the recorded production cutover.

## Cache-Safe Releases

Run `npm run build:release` after changing frontend sources or the release version
and before committing a release. It writes content-hashed browser modules and
updates all production HTML entry points and versioned stylesheet URLs. Commit
the generated `assets/dist` files and `assets/release-manifest.json` alongside
the source. Keep older generated files so open tabs retain their dependencies.
The release tests reject stale builds or mismatched version labels.

The local dev server maps generated entries back to editable source modules.
Run `node scripts/test-update-browser.mjs` for a cacheable two-release fixture at
`http://127.0.0.1:8766/index.html`; Refresh Dashboard should load the new version
and remove the notice without a hard refresh. This fixture never uses Firebase.

## Start and Test

Use Node 24.12 or newer and Java 21 with the Firebase CLI installed. Install root
and functions dependencies with `npm ci` and `npm ci --prefix functions`.
Run `npm run dev`, then `npm run seed:local` once. Open http://localhost:8765/.
The seed preserves existing review data unless explicitly run with `--reset`.

Local Firebase uses the isolated `demo-hc-testing-center` project. Auth, database
and functions listen on loopback ports 9099, 9000 and 5001 respectively. The site
server also binds only to loopback. No production fallback is used on localhost.

Run `npm test` for unit regressions. With the emulators running, run
`npm run test:integration` for API and database-rule checks. The API test creates
temporary accounts and claims an available seat; it cleans up only its own data.
The rules test uses a separate namespace and never resets the review database.

## Production Gate

Auto themes use the published Harper 2026 and Spring/Summer 2027 semester starts
in `assets/js/theme-calendar.mjs`, with a December 1 winter override. Beyond
August 13, 2027, month-based seasonal boundaries are explicitly a fallback.
Update the calendar table when the next official dates become available.
Choosing a manual theme disables automatic date-based switching for that profile.

Activity records are prospective: old actions cannot be attributed retroactively.
`actorUid` is stable even if an employee's name changes; `countsAsStudentEntry`
marks timer/session creations, not unique people or attendance. Deleted accounts
do not remove their historical action records. Future metrics must define how to
handle replacements, duplicate entries and reservations before ranking employees.

Do not deploy this preview until review and migration approval are complete:

1. Export and retain a production database backup and the current site/extension.
2. Enable the approved Firebase authentication provider and verify existing users.
3. Configure the real Firebase web API key in the frontend and backend reset-email
   environment. The placeholder in this checkout is intentionally not deployable.
4. Configure `PROTECTED_DEVELOPER_UID` to Darren's actual production Auth UID,
   not his email and not the local demo UID. Verify Joe's actual email and UID.
5. Create approved `users/<uid>` profiles with name, email, active and role.
   Darren is Developer; Joe and testing@harpercollege.edu are Managers.
   Never copy demo accounts or their passwords into production.
6. Confirm the Firebase billing plan supports the selected functions deployment,
   configure budget alerts, and review credentials and account-reset policy with IT.
7. Inspect legacy timer/session/reference shapes against the new validation rules.
   Preserve existing IDs and history; do not seed or overwrite the production root.
8. Coordinate the functions, database rules and frontend cutover. Old clients write
   directly and will be rejected by the new backend-only operational rules.
   Close old tabs and update every workstation together.
9. Review the Chrome extension's storage/alarms permissions before installing it.
   Rebuild with `npm run package:extension`. Test actual YouTube duck/restore on the
   alarm workstation; mocked tests cannot prove Chrome media behavior.
10. Smoke-test every role, login, presence, timer, session, reference editor, alarm,
    pop-out and account-management workflow before opening staff access.

Manager password replacement is intentionally powerful. Passwords must never be
logged or emailed in plaintext. Action Log entries record the operator and action,
not credentials. Disabling an account blocks database access immediately.

## Rollback

The verified pre-change backup is outside this checkout in
`HC-Testing-Center-backups/2.7.3-before-3.0.0-2026-12-03-032344`.
Restore code and compatible database rules together only after explicitly approving
a rollback. Do not overwrite review edits or newer production data blindly.
