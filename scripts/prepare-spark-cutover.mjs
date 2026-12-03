import fs from "node:fs";
import path from "node:path";
import { planSparkMigration } from "./spark-migration-plan.mjs";
import { ROLES } from "../functions/domain.mjs";

const root = path.resolve(import.meta.dirname, "..");
const backup = process.argv[2], profileFile = process.argv[3], output = process.argv[4];
if (!backup || !profileFile || !output) throw new Error("Usage: node scripts/prepare-spark-cutover.mjs backup.json profiles.json .local/cutover.json");
const target = path.resolve(root, output), relative = path.relative(path.join(root, ".local"), target);
if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Keep private cutover output inside .local.");
const before = JSON.parse(fs.readFileSync(backup, "utf8"));
const approved = JSON.parse(fs.readFileSync(profileFile, "utf8"));
const plan = planSparkMigration(before), now = Date.now();
const users = structuredClone(before.users || {});
for (const [uid, profile] of Object.entries(approved)) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !profile.name || profile.name.length > 64 || !ROLES.includes(profile.role) ||
      typeof profile.active !== "boolean" || !/^[^@\s]+@harpercollege\.edu$/i.test(profile.email)) throw new Error("Invalid approved staff profile.");
  users[uid] = { ...users[uid], ...profile, uid };
}
if (!Object.values(users).some(user => user.email === "bd13311@harpercollege.edu" && user.role === "Developer" && user.active)) throw new Error("Protected Developer is missing.");
for (const user of Object.values(users)) if (user.email?.toLowerCase() === "testing@harpercollege.edu") user.name = "TC";
const writes = { workspace: plan.workspace, staffCreations: plan.staffCreations, users,
  "settings/displayTheme": plan.displayTheme, "settings/untimedInstructors": plan.instructors };
for (const [id, item] of Object.entries(before.announcements || {})) writes[`announcements/${id}`] = { ...item, id, updatedAtMs: item.updatedAtMs || item.createdAtMs || now };
fs.writeFileSync(target, JSON.stringify(writes, null, 2), { flag: "wx" });
console.log(`Prepared ${Object.keys(plan.seats).length} occupied seats and ${Object.keys(users).length} profiles. No database writes performed.`);
console.log("For an already-frozen cutover only: re-export the database, compare migration sources, then apply this file atomically with Firebase CLI database:update. Never run old and new clients together.");
