import { db } from "./firebase.js";
import { ref, onValue } from "../vendor/firebase-database.js";
export function onOperationalValue(collection, callback, onError) {
  let seats = {}, connections = {}, previous;
  function render() {
    const records = {};
    for (const [seat, entry] of Object.entries(seats)) {
      if (collection === "seatClaims" && entry.claim && connections[entry.claim.connectionId]?.uid === entry.claim.ownerUid) records[seat] = entry.claim;
      else if (collection === "timers" && entry.timer) records[entry.timer.id] = entry.timer;
      else if (collection === "seatStatuses" && entry.session) records[entry.session.id] = entry.session;
    }
    const ordered = collection === "seatClaims" ? records : Object.fromEntries(Object.entries(records).sort((a, b) => (a[1].createdAtMs || 0) - (b[1].createdAtMs || 0)));
    const encoded = JSON.stringify(ordered);
    if (encoded === previous) return;
    previous = encoded;
    callback({ val: () => ordered });
  }
  const stopSeats = onValue(ref(db, "workspace/seats"), snapshot => { seats = snapshot.val() || {}; render(); }, onError);
  const stopConnections = collection === "seatClaims" ? onValue(ref(db, "claimConnections"), snapshot => { connections = snapshot.val() || {}; render(); }, onError) : () => {};
  return () => { stopSeats(); stopConnections(); };
}
