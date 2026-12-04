import { REVIEW_SALT, REVIEW_DIGEST } from "../demo/review-access.mjs";
export const REVIEW_ACCESS_KEY = "hc-it-demo-access-until";
export async function verifyReviewPassword(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${REVIEW_SALT}:${value}`));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("") === REVIEW_DIGEST;
}
export function reviewUnlocked(storage = localStorage, now = Date.now()) {
  try { const expiry = Number(storage.getItem(REVIEW_ACCESS_KEY)); return expiry > now && expiry <= now + 3_600_000; }
  catch { return false; }
}
