export const REVIEWER_UID = "demo-reviewer";
import { APP_VERSION } from '../js/update-check.mjs';
export const demoProfile = { uid: REVIEWER_UID, name: "Demo Reviewer", email: "reviewer@example.invalid", role: "Developer", active: true, theme: "default", avatar: "clipboard" };
export const listeners = new Set();

export function initialDemoData(now = Date.now()) {
  const timer = (id, seat, student, test, seconds, paused = false) => ({ id, seat, lab: seat[0], student, test, durationSeconds: seconds, paused, pausedRemaining: paused ? seconds : null,
    endAt: paused ? null : now + seconds * 1000, closingDeadlineMs: now + 8 * 3_600_000, createdAtMs: now - 120_000, createdAt: new Date(now - 120_000).toISOString(), revision: 0, alarmGeneration: 1, alarmDismissed: false, flag: "none", calculatorBorrowed: false });
  const session = (id, seat, student, testType, status = "Occupied") => ({ id, seat, lab: seat[0], student, testType, status, instructorLastName: "", createdAtMs: now - 90_000, createdAt: new Date(now - 90_000).toISOString(), revision: 0, flag: "none", calculatorBorrowed: testType === "Placement" });
  const seats = { C1: { timer: timer("demo-timer-1", "C1", "Alex", "Rivera", 4200) }, C16: { timer: timer("demo-timer-2", "C16", "Blair", "Chen", 2700, true) }, B7: { timer: timer("demo-timer-3", "B7", "Casey", "Patel", 600) }, C28: { session: session("demo-session-1", "C28", "Morgan", "Placement") }, C46: { session: session("demo-session-2", "C46", "", "CNA", "Reserved") } };
  const history = {};
  for (let index = 0; index < 18; index++) {
    const id = `demo-history-${index}`, lab = index % 2 ? "B" : "C", createdAtMs = now - (index + 1) * 3_600_000;
    history[id] = { id, lab, seat: `${lab}${index % 12 + 1}`, student: ["Alex", "Blair", "Casey"][index % 3], type: index % 3 ? "seatStatus" : "timer", testType: ["Placement", "CNA", "GED"][index % 3], test: "Rivera", createdAtMs, createdAt: new Date(createdAtMs).toISOString(), removedAtMs: createdAtMs + 1800_000, removedAt: new Date(createdAtMs + 1800_000).toISOString() };
  }
  const actionLog = {}, staffCreations = {};
  for (let index = 0; index < 18; index++) {
    const id = `demo-action-${index}`, actorUid = index % 2 ? REVIEWER_UID : "demo-colleague", actorName = index % 2 ? "Demo Reviewer" : "Sample Colleague", atMs = now - index * 60_000, actionType = index % 3 ? "createTimer" : "createSession";
    actionLog[id] = { actorUid, actorName, actionType, action: actionType === "createTimer" ? "Timer created" : "Session created", target: "C1", detail: "Fictional demonstration entry", atMs, countsAsStudentEntry: true };
    staffCreations[id] = { actorUid, actorName, actionType, atMs, seat: index % 2 ? (index % 3 ? 'C16' : 'B7') : 'C1', countsAsSeatCheckIn: true };
  }
  return { users: { [REVIEWER_UID]: { ...demoProfile }, "demo-colleague": { uid: "demo-colleague", name: "Sample Colleague", email: "colleague@example.invalid", role: "Regular", active: true } },
    workspace: { schemaVersion: 1, seats }, claimConnections: {}, presence: { reviewer: { uid: REVIEWER_UID, name: "Demo Reviewer" }, colleague: { uid: "demo-colleague", name: "Sample Colleague" } },
    settings: { displayTheme: "default", untimedInstructors: ["Rivera", "Chen"] }, history, actionLog, staffCreations,
    instructors: { "demo-rivera": { id: "demo-rivera", firstName: "Jordan", lastName: "Rivera", department: "Sample Department", code: "DEMO", extension: "0101", alternatePhone: "", pinned: true }, "demo-chen": { id: "demo-chen", firstName: "Taylor", lastName: "Chen", department: "Sample Department", code: "DEMO", extension: "0102", alternatePhone: "" }, "demo-patel": { id: "demo-patel", firstName: "Avery", lastName: "Patel", department: "Sample Department", code: "DEMO", extension: "0103", alternatePhone: "" } },
    resources: { "demo-resource": { id: "demo-resource", title: "Harper College", url: "https://www.harpercollege.edu/", category: "Sample", description: "Public college website. This reference is sample data.", pinned: true, openCount: 2, createdAtMs: now } },
    guides: { "demo-guide": { id: "demo-guide", title: "Sample Testing Workflow", category: "Sample", content: "## Demonstration\nThis is fictional reference content for IT evaluation.\n\n1. Select a lab seat.\n2. Create a sample timer or session.\n3. Clear the sample when finished.", pinned: true, createdAtMs: now } },
    faqs: { "demo-faq": { id: "demo-faq", question: "Will changes here affect the Testing Center?", answer: "No. This isolated demonstration uses fictional data in memory and does not connect to Firebase.", category: "Sample", pinned: true, createdAtMs: now } },
    announcements: { "demo-announcement": { id: "demo-announcement", text: "**IT evaluation demo:** fictional sample records only.", priority: "info", createdAtMs: now, updatedAtMs: now } },
    feedback: { [REVIEWER_UID]: { "demo-feedback": { authorUid: REVIEWER_UID, authorName: "Demo Reviewer", createdAtMs: now - 60_000, type: "Suggestion", subject: "Sample feedback submission", description: "This fictional report demonstrates the staff feedback workflow.", version: APP_VERSION, page: "dashboard.html", browser: "Demo browser", status: "Reviewing", response: "Sample administrator response.", responseBy: REVIEWER_UID, responseName: "Demo Reviewer", reviewedAtMs: now - 30_000 } } } };
}

export let state = initialDemoData();
export function notifyDemo() { for (const listener of listeners) listener(); }
export function replaceDemo(next) { state = structuredClone(next); notifyDemo(); }
export function readDemo(path = "") {
  if (path === ".info/connected") return true;
  return path.split("/").filter(Boolean).reduce((value, key) => value?.[key], state) ?? null;
}
export function writeDemo(path, value, notify = true) {
  const keys = path.split("/").filter(Boolean);
  if (!keys.length) state = structuredClone(value || {});
  else {
    let node = state;
    for (const key of keys.slice(0, -1)) node = node[key] ||= {};
    if (value == null) delete node[keys.at(-1)]; else node[keys.at(-1)] = structuredClone(value);
  }
  if (notify) notifyDemo();
}
