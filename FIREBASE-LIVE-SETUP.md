# Firebase Live Setup for 3.0.0

ARCHIVED BLAZE PLAN: the current release targets Spark. Use `SPARK-LIVE-SETUP.md`
and `database.spark.rules.json` instead. This file is retained for the future
Functions restoration, not today's release.

Nothing in this checklist has been deployed. Do not change live rules while the
old dashboard is still being used: the new rules reject its unauthenticated writes.

## Prepare in Firebase Console

1. Confirm the production project ID and Realtime Database URL. This checkout
   currently expects `hc-testing-center` and its default Realtime Database.
2. Export the current database JSON and save the current Rules text separately.
   Keep the verified 2.7.3 code backup as well.
3. Enable Email/Password under Authentication > Sign-in method. Reuse existing
   employee accounts rather than creating duplicates. No public sign-up UI exists.
4. Under Authentication > Settings > Authorized domains, verify
   `d-bergman.github.io` is included (hostname only, not the repository path).
5. Under Project settings > General > Your apps, obtain the web app Firebase
   configuration. Replace the production placeholder in `assets/js/firebase.js`
   and verify every config field against the console. The web API key belongs in
   client configuration; do not substitute an Admin SDK service-account key.
6. Enable the Blaze billing plan for the Cloud Functions backend. Configure budget
   alerts; alerts are notifications, not a hard spending cap.
7. Copy Darren's actual Auth UID from Authentication > Users. Verify Joe's actual
   email/UID and the UID for `testing@harpercollege.edu`.

## Bootstrap Approved Staff Profiles

Authentication accounts alone do not grant dashboard access. Add a matching
Realtime Database child at `users/<AUTH_UID>` for each employee:

```json
{
  "name": "Darren",
  "email": "bd13311@harpercollege.edu",
  "role": "Developer",
  "active": true,
  "theme": "auto",
  "avatar": "cat"
}
```

Use each employee's own UID, name, email and intended role. Joe and the testing
account are Managers. Other employees should be Regular or Elevated as agreed.
Never import the emulator's users, passwords or demo records into production.
Add/import only the intended children, never overwrite the database root.

Regular: operational work and reference editing. Elevated: also announcements
and history deletion. Manager: also account administration and Action Log.
Developer: full access; Darren's configured UID is protected from account edits.

## Configure and Deploy the Backend

Create an ignored file `functions/.env.hc-testing-center` from `.env.example`:

```dotenv
PROTECTED_DEVELOPER_UID=THE_ACTUAL_DARREN_AUTH_UID
FIREBASE_WEB_API_KEY=THE_PRODUCTION_WEB_API_KEY
```

Use the actual project ID in the filename if it differs. Do not commit this file
or any service-account private key. Confirm reset-email templates and sender in
Firebase Authentication; test delivery to a work email.

Deployment requires a Firebase CLI login with permission for the production
project and a supported Node runtime. This checkout targets Node 24.

During an approved maintenance window, close staff tabs and pause data entry.
From this repository, the intended deployment commands are:

```powershell
firebase deploy --project hc-testing-center --only functions:dashboardApi
firebase deploy --project hc-testing-center --only database
```

The Rules source is `database.rules.json`. CLI deployment replaces live rules;
do not leave the old date-based public read/write rules enabled afterward.
The function URL must match `assets/js/firebase.js`; production CORS must include
the actual site origin. The HTTP function verifies Firebase ID tokens and roles.

## Publish and Validate Together

The frontend can stay on GitHub Pages; Firebase Hosting migration is not required.
Publish the approved frontend only as part of the coordinated backend/rules
cutover. Check old data compatibility before deployment; do not reset live data.
Replace the extension on approved workstations and review its new permissions.

Verify sign-in and shortform, all four roles, protected Developer, presence,
simultaneous seat claims, timer/session creation, moves, check-in, +5, closing
protection, queued alarms over settings, audio duck/restore, pop-out paging,
history deletion, account controls, reset emails, metrics and Action Log paging.

Keep detailed logs for now. The Staff leaderboard currently aggregates creation
events from Action Log, so deleting those events would reduce historical counts.
Add and verify independent daily creation aggregates before enabling retention.

If cutover fails, restore compatible frontend and rules together from the saved
versions. Do not overwrite newer production data blindly.

Official references:
- https://firebase.google.com/docs/auth/web/password-auth
- https://firebase.google.com/docs/functions/manage-functions
- https://firebase.google.com/docs/functions/config-env
- https://firebase.google.com/docs/rules/manage-deploy
- https://docs.cloud.google.com/functions/docs/runtime-support
