export { db } from "./demo-database.mjs";
export const isLocal = true;
export const connectionId = "isolated-demo-window";
export const app = Object.freeze({ demoOnly: true });
export const auth = Object.freeze({ currentUser: null });
