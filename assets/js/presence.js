import { db, connectionId } from "./firebase.js";
import { ref, onValue, onDisconnect, set, remove, serverTimestamp } from "../vendor/firebase-database.js";

let stop;
let presenceRef;
export function startPresence(profile) {
  if (stop || document.body.classList.contains("timer-window-body")) return;
  presenceRef = ref(db, `presence/${connectionId}`);
  stop = onValue(ref(db, ".info/connected"), async snapshot => {
    if (snapshot.val() !== true) return;
    try {
      await onDisconnect(presenceRef).remove();
      await set(presenceRef, { uid: profile.uid, name: profile.name, connectedAt: serverTimestamp() });
    } catch (error) { console.warn("Presence could not be refreshed.", error.code); }
  });
}

export async function stopPresence() {
  stop?.();
  stop = null;
  if (presenceRef) {
    try { await remove(presenceRef); } catch {}
  }
}
