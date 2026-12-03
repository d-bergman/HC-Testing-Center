import { auth, apiUrl, connectionId } from "./firebase.js";

export async function dashboardAction(action, data = {}) {
  if (!auth.currentUser) throw new Error("Please sign in to continue.");
  const token = await auth.currentUser.getIdToken();
  let response;
  try {
    response = await fetch(apiUrl, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, data: { ...data, connectionId } }), signal: AbortSignal.timeout(55_000)
    });
  } catch {
    throw new Error("Could not reach the dashboard service. Your changes have not been confirmed; reconnect and try again.");
  }
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "The change could not be saved.");
    error.status = response.status;
    throw error;
  }
  return result;
}
