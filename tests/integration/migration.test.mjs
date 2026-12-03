import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";

test("migration CLI dry-run, apply and repeat preserve legacy data in an isolated emulator", async () => {
  const project = "demo-hc-migration-rehearsal";
  const url = `http://127.0.0.1:9000/.json?ns=${project}-default-rtdb`;
  const headers = { Authorization: "Bearer owner", "Content-Type": "application/json" };
  const source = { users: { tc: { email: "testing@harpercollege.edu", name: "Testing", role: "Manager", active: true } },
    timers: { timer: { id: "timer", lab: "C", seat: "C1", student: "Test", test: "Thoele", paused: true, pausedRemaining: 3600, durationSeconds: 3600, createdAtMs: 1796292000000 } },
    seatStatuses: { session: { id: "session", lab: "B", seat: "B1", student: "", testType: "Placement", status: "Reserved", createdAtMs: 1796292000001 } },
    history: { keep: { student: "Test" } }, feedback: { staff: { keep: { subject: "Retain" } } } };
  assert.equal((await fetch(url, { method: "PUT", headers, body: JSON.stringify(source) })).ok, true);
  const run = args => spawnSync(process.execPath, ["scripts/migrate-spark.mjs", "--project", project, ...args], { cwd: new URL("../../", import.meta.url), encoding: "utf8", timeout: 20_000 });
  const dry = run([]);
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /Dry run only/);
  assert.deepEqual(await (await fetch(url, { headers })).json(), source);
  const applied = run(["--apply"]);
  assert.equal(applied.status, 0, applied.stderr);
  const after = await (await fetch(url, { headers })).json();
  assert.equal(after.workspace.seats.C1.timer.pausedRemaining, 3600);
  assert.equal(after.workspace.seats.B1.session.status, "Reserved");
  assert.equal(after.users.tc.name, "TC");
  assert.deepEqual(after.timers, source.timers);
  assert.deepEqual(after.seatStatuses, source.seatStatuses);
  assert.deepEqual(after.history, source.history);
  assert.deepEqual(after.feedback, source.feedback);
  const backup = applied.stdout.match(/Backup: (.+)/)?.[1].trim();
  assert.ok(backup);
  assert.deepEqual(JSON.parse(await readFile(backup, "utf8")), source);
  const repeated = run(["--apply"]);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.match(repeated.stdout, /already exists/);
  assert.deepEqual(await (await fetch(url, { headers })).json(), after);
});
