export const FEEDBACK_TYPES = ["Suggestion", "Bug Report", "General Feedback"];
export const FEEDBACK_STATUSES = ["New", "Reviewing", "Planned", "Resolved", "Not Planned"];

export function feedbackInput(input) {
  const type = String(input.type || "");
  const subject = String(input.subject || "").trim();
  const description = String(input.description || "").trim();
  if (!FEEDBACK_TYPES.includes(type)) throw new Error("Choose a feedback type.");
  if (!subject || subject.length > 120) throw new Error("Enter a subject of up to 120 characters.");
  if (!description || description.length > 4000) throw new Error("Enter a description of up to 4,000 characters.");
  return { type, subject, description };
}

export function feedbackReview(input) {
  if (!FEEDBACK_STATUSES.includes(input.status)) throw new Error("Choose a valid status.");
  const response = String(input.response || "").trim();
  if (response.length > 4000) throw new Error("Keep the response within 4,000 characters.");
  return { status: input.status, response };
}

export function feedbackPage(records, { type = "", status = "", search = "", page = 0 } = {}) {
  const term = search.trim().toLowerCase();
  const filtered = records.filter(item => (!type || item.type === type) && (!status || item.status === status) &&
    [item.subject, item.description, item.authorName].join(" ").toLowerCase().includes(term))
    .sort((a, b) => b.createdAtMs - a.createdAtMs || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const index = Math.min(Math.max(0, page), pages - 1);
  return { rows: filtered.slice(index * 10, (index + 1) * 10), page: index, pages, total: filtered.length };
}
