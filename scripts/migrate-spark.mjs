import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { planSparkMigration, migrationSourceUnchanged } from "./spark-migration-plan.mjs";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault, deleteApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const projectIndex = process.argv.indexOf("--project");
const projectId = projectIndex >= 0 ? process.argv[projectIndex + 1] : "demo-hc-testing-center";
if (!projectId || !/^[a-z0-9-]+$/.test(projectId)) throw new Error("Specify a valid project ID.");
const local = projectId.startsWith("demo-");
if (local) process.env.FIREBASE_DATABASE_EMULATOR_HOST = "127.0.0.1:9000";
else if (process.env.FIREBASE_DATABASE_EMULATOR_HOST) throw new Error("Remove emulator environment variables before preparing production.");
const app = initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`, ...(!local && { credential: applicationDefault() }) });
try {
  const db = getDatabase(app), before = (await db.ref().get()).val() || {};
  if (before.workspace?.schemaVersion === 1) { console.log("Spark workspace already exists; no migration performed."); process.exitCode = 0; }
  else {
    const { seats, staffCreations, workspace, displayTheme, instructors } = planSparkMigration(before);
    console.log(`${projectId}: ${Object.keys(seats).length} occupied seats and ${Object.keys(staffCreations).length} existing staff creation events.`);
    const backupDirectory = path.resolve(import.meta.dirname, "../.local"); fs.mkdirSync(backupDirectory, { recursive: true });
    const backup = path.join(backupDirectory, `${projectId}-before-spark-${Date.now()}.json`);
    fs.writeFileSync(backup, JSON.stringify(before, null, 2), { flag: "wx" }); console.log(`Backup: ${backup}`);
    if (!process.argv.includes("--apply")) console.log("Dry run only. Review the backup, then rerun with --apply during the approved cutover.");
    else {
      const result = await db.ref().transaction(current => {
        if (current === null) return null;
        current ||= {};
        // Abort if an old workstation wrote anything relevant after this backup.
        if (current.workspace != null || !migrationSourceUnchanged(before, current)) return undefined;
        const next = structuredClone(current);
        next.workspace = workspace; next.staffCreations = staffCreations;
        next.settings = { ...next.settings, displayTheme, untimedInstructors: instructors };
        for (const [id, item] of Object.entries(next.announcements || {})) next.announcements[id] = { ...item, id, updatedAtMs: item.updatedAtMs || item.createdAtMs || Date.now() };
        for (const user of Object.values(next.users || {})) if (user.email?.toLowerCase() === "testing@harpercollege.edu") user.name = "TC";
        return next;
      }, undefined, false);
      if (!result.committed || result.snapshot.child("workspace/schemaVersion").val() !== 1) throw new Error("Migration aborted: data changed after backup or a workspace appeared. Freeze old clients and rerun the dry-run; no migration writes were made.");
      console.log("Spark workspace prepared. Legacy collections were retained unchanged for rollback; do not run old clients against the new workspace.");
    }
  }
} finally { await deleteApp(app); }
