import test from "node:test";
import assert from "node:assert/strict";
import { feedbackInput, feedbackReview, feedbackPage } from "../assets/js/feedback-model.mjs";

test("feedback validates type and bounded required text", () => {
  assert.deepEqual(feedbackInput({ type: "Bug Report", subject: "  Alarm  ", description: " Details " }), { type: "Bug Report", subject: "Alarm", description: "Details" });
  for (const input of [{ type: "Other", subject: "x", description: "x" }, { type: "Suggestion", subject: " ", description: "x" }, { type: "Suggestion", subject: "x", description: "x".repeat(4001) }]) assert.throws(() => feedbackInput(input));
  assert.throws(() => feedbackReview({ status: "Deleted", response: "x" }));
  assert.throws(() => feedbackReview({ status: "Reviewing", response: "x".repeat(4001) }));
  assert.deepEqual(feedbackReview({ status: "Resolved", response: " Fixed " }), { status: "Resolved", response: "Fixed" });
});

test("feedback pages are newest first, ten rows, and filtered", () => {
  const items = Array.from({ length: 23 }, (_, index) => ({ id: String(index), createdAtMs: index, type: index % 2 ? "Bug Report" : "Suggestion", status: "New", subject: `Item ${index}`, authorName: "Staff" }));
  assert.equal(feedbackPage(items).rows[0].id, "22");
  assert.equal(feedbackPage(items).rows.length, 10);
  assert.equal(feedbackPage(items, { page: 9 }).rows.length, 3);
  assert.equal(feedbackPage(items, { type: "Bug Report" }).total, 11);
  assert.equal(feedbackPage(items, { search: "STAFF", status: "Resolved" }).total, 0);
});
