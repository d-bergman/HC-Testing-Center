import { ref, runTransaction } from "../vendor/firebase-database.js";
import { notify } from "./safe-ui.js";

export async function trackOpen(db, collection, id) {
  try {
    await runTransaction(ref(db, `${collection}/${id}`), current => current ? {
      ...current, openCount: (Number(current.openCount) || 0) + 1,
      lastOpenedAtMs: Date.now(), lastOpenedAt: new Date().toISOString()
    } : undefined, { applyLocally: false });
  } catch { notify("The page opened, but its usage count could not be updated.", true); }
}
