import test from "node:test";
import assert from "node:assert/strict";
import { onlineStaff } from "../assets/js/online-staff.mjs";
test("online count deduplicates staff, ignores legacy entries and marks the current user", () => {
  const people = onlineStaff({ a: { uid: "d", name: "Darren" }, b: { uid: "d", name: "Darren" }, c: { uid: "j", name: "Jae" }, legacy: { name: "Old" }, invalid: { uid: "x", name: " " } }, "d");
  assert.equal(people.length, 2); assert.equal(people[0].name, "Darren"); assert.equal(people[0].own, true); assert.equal(people[1].own, false);
  assert.deepEqual(onlineStaff(null, "d"), []);
});
