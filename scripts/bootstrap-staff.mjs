import { createRequire } from "node:module";
import fs from "node:fs";
import { DEFAULT_PROFILE_ICON } from "../functions/profile-icons.mjs";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault, deleteApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { getAuth } = require("firebase-admin/auth");
const index = process.argv.indexOf("--project"), projectId = index >= 0 ? process.argv[index + 1] : "";
if (!projectId || projectId.startsWith("demo-") || process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIREBASE_DATABASE_EMULATOR_HOST) throw new Error("Specify the verified production --project and remove emulator environment variables. This is a production-only bootstrap, dry-run by default.");
const people = JSON.parse(fs.readFileSync(new URL("./production-staff.json", import.meta.url), "utf8"));
const app = initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`, credential: applicationDefault() });
try {
  const auth = getAuth(app), db = getDatabase(app), writes = {};
  for (const person of people) {
    const account = await auth.getUser(person.uid);
    if (!account.email || (person.expectedEmail && account.email.toLowerCase() !== person.expectedEmail)) throw new Error(`UID/email mismatch for ${person.name}. Nothing has been written.`);
    const previous = (await db.ref(`users/${person.uid}`).get()).val() || {};
    writes[`users/${person.uid}`] = { ...previous, name: person.name, email: account.email, role: person.role, active: !account.disabled, theme: previous.theme || "auto", avatar: previous.avatar || DEFAULT_PROFILE_ICON };
    console.log(`${person.name}: ${account.email}, ${person.role}, ${account.disabled ? "disabled" : "active"}`);
  }
  if (!process.argv.includes("--apply")) console.log("Dry run only. No profiles or Auth accounts changed.");
  else { await db.ref().update(writes); console.log("Approved RTDB profiles saved. Authentication accounts and passwords were not changed."); }
} finally { await deleteApp(app); }
