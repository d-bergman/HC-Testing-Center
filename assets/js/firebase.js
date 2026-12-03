import { initializeApp } from "../vendor/firebase-app.js";
import { getAuth, connectAuthEmulator } from "../vendor/firebase-auth.js";
import { getDatabase, connectDatabaseEmulator } from "../vendor/firebase-database.js";

export const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const projectId = isLocal ? "demo-hc-testing-center" : "hc-testing-center";
export const app = initializeApp({
  apiKey: isLocal ? "demo-api-key" : "AIzaSyCfZUtzDSnKExe32DCy0rr4axU1tnY4K78",
  authDomain: `${projectId}.firebaseapp.com`,
  databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`,
  projectId,
  storageBucket: `${projectId}.firebasestorage.app`,
  messagingSenderId: "555153286496",
  appId: "1:555153286496:web:76dddf80bd00af838f2a05"
});
export const auth = getAuth(app);
export const db = getDatabase(app);
if (isLocal) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectDatabaseEmulator(db, "127.0.0.1", 9000);
}
export const apiUrl = isLocal
  ? "http://127.0.0.1:5001/demo-hc-testing-center/us-central1/dashboardApi"
  : "https://us-central1-hc-testing-center.cloudfunctions.net/dashboardApi";
export const connectionId = crypto.randomUUID();
