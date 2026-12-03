import test from "node:test";
import assert from "node:assert/strict";
import { createQuickSeatClaim } from "../assets/js/quick-seat-claim.mjs";

test("quick modal opens before network completion and only becomes ready after confirmation", async () => {
  let resolve; const events = [];
  const flow = createQuickSeatClaim({ pending: () => events.push("open"), acquire: () => new Promise(done => { resolve = done; }), ready: () => events.push("ready"), release: async () => {}, failed() {} });
  const opening = flow.open({ seat: "C1" });
  assert.deepEqual(events, ["open"]);
  assert.equal(await flow.open({ seat: "C2" }), false);
  resolve(); await opening;
  assert.deepEqual(events, ["open", "ready"]);
});

test("cancelled pending claims are released without re-enabling a closed modal", async () => {
  let resolve; const events = [];
  const flow = createQuickSeatClaim({ pending() {}, acquire: () => new Promise(done => { resolve = done; }), ready: () => events.push("ready"), release: async selection => events.push(selection.seat), failed() {} });
  const opening = flow.open({ seat: "C1" }); flow.cancel(); resolve();
  assert.equal(await opening, false);
  assert.deepEqual(events, ["C1"]);
});

test("claim failures never enable submission and clean up connection markers", async () => {
  const events = [];
  const flow = createQuickSeatClaim({ pending() {}, acquire: async () => { throw new Error("Already selected"); }, ready: () => events.push("ready"), release: async () => events.push("release"), failed: error => events.push(error.message) });
  assert.equal(await flow.open({ seat: "C1" }), false);
  assert.deepEqual(events, ["release", "Already selected"]);
});
