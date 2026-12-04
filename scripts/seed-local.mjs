import { createRequire } from "node:module";
import { DEFAULT_PROFILE_ICON } from "../functions/profile-icons.mjs";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIREBASE_DATABASE_EMULATOR_HOST = "127.0.0.1:9000";
const projectId = "demo-hc-testing-center";
initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com` });
const auth = getAuth(), db = getDatabase();
if ((await db.ref("users/developer-darren").get()).exists() && !process.argv.includes("--reset")) {
  console.log("Local accounts already exist; review data preserved."); process.exit(0);
}
const now = Date.now();
const password = "PreviewOnly!300";
const people = [
  ["developer-darren", "Darren", "bd13311@harpercollege.edu", "Developer"],
  ["manager-joe", "Joe", "joe@harpercollege.edu", "Manager"],
  ["manager-testing", "TC", "testing@harpercollege.edu", "Manager"],
  ["elevated-jae", "Jae", "jae.demo@harpercollege.edu", "Elevated"],
  ["regular-demo", "Staff", "staff.demo@harpercollege.edu", "Regular"]
];
const users = {};
for (const [uid, name, email, role] of people) {
  try { await auth.createUser({ uid, email, displayName: name, password }); }
  catch (error) { if (error.code !== "auth/uid-already-exists" && error.code !== "auth/email-already-exists") throw error; await auth.updateUser(uid, { password, disabled: false }); }
  users[uid] = { uid, name, email, role, active: true, theme: "winter", avatar: DEFAULT_PROFILE_ICON, createdAtMs: now };
}
const timers = {};
const examples = [["C12", "Alex", "Shryock", 360], ["C16", "Sam", "Thoele", 1800], ["C8", "Taylor", "Shryock", 3600], ["C32", "Jordan", "Thoele", 5400], ["B17", "Morgan", "Shryock", 7200], ["B13", "Casey", "Thoele", 9000], ["B19", "Riley", "Shryock", 10800]];
examples.forEach(([seat, student, test, seconds], index) => {
  const id = `preview-timer-${index}`;
  timers[id] = { id, lab: seat[0], seat, student, test, paused: index === 3, pausedRemaining: seconds, endAt: now + seconds * 1000, durationSeconds: seconds, alarmGeneration: 1, alarmDismissed: false, flag: "none", calculatorBorrowed: index === 1, revision: 1, createdAtMs: now, createdAt: new Date(now).toISOString() };
});
const seatStatuses = {
  "preview-reserved": { id: "preview-reserved", lab: "C", seat: "C46", student: "Jamie", testType: "Untimed", instructorLastName: "Shryock", status: "Reserved", flag: "none", calculatorBorrowed: false, revision: 1, createdAtMs: now },
  "preview-placement": { id: "preview-placement", lab: "C", seat: "C28", student: "Robin", testType: "Placement", status: "Occupied", flag: "none", calculatorBorrowed: true, revision: 1, createdAtMs: now },
  "preview-untimed": { id: "preview-untimed", lab: "B", seat: "B7", student: "Avery", testType: "Untimed", instructorLastName: "Thoele", status: "Occupied", flag: "none", calculatorBorrowed: false, revision: 1, createdAtMs: now }
};
const seats = {};
for (const timer of Object.values(timers)) seats[timer.seat] = { timer };
for (const session of Object.values(seatStatuses)) seats[session.seat] = { session };
await db.ref().set({ users, timers, seatStatuses,
  workspace: { schemaVersion: 1, seats, lastOperation: { id: "local-seed", actorUid: "bootstrap", kind: "migration", atMs: now } },
  settings: { displayTheme: "winter", untimedInstructors: ["Thoele", "Shryock"] },
  instructors: { thoele: { id: "thoele", firstName: "Preview", lastName: "Thoele", department: "Preview", createdAtMs: now }, shryock: { id: "shryock", firstName: "Preview", lastName: "Shryock", department: "Preview", createdAtMs: now } },
  actionLog: { initialized: { actorUid: "developer-darren", actorName: "Darren", action: "Local preview initialized", target: "demo-hc-testing-center", atMs: now } }
});
console.log("Demo data only. Login: bd13311 / " + password);
console.log("Other local logins: joe, testing, jae.demo, staff.demo (same demo password).");
console.log("Joe's demo email is a placeholder; production requires his actual Firebase account.");
process.exit(0);
