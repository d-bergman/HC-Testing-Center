import { readDemo, writeDemo, listeners, notifyDemo } from "./demo-store.mjs";
export const db = Object.freeze({ demoOnly: true });
export const getDatabase = () => db;
export function ref(_db, path = "") { return { path: path.replace(/^\/+|\/+$/g, ""), key: path.split("/").filter(Boolean).at(-1) || null }; }
export function query(target, ...constraints) { return { ...target, constraints }; }
export const orderByChild = value => ({ kind: "order", value });
export const limitToLast = value => ({ kind: "last", value });
export const endAt = (value, key) => ({ kind: "end", value, key });
function valueFor(target) {
  let value = readDemo(target.path);
  if (target.constraints?.length && value) {
    let rows = Object.entries(value), field;
    for (const rule of target.constraints) {
      if (rule.kind === "order") { field = rule.value; rows.sort((a, b) => (a[1][field] || 0) - (b[1][field] || 0) || a[0].localeCompare(b[0])); }
      if (rule.kind === "last") rows = rows.slice(-rule.value);
      if (rule.kind === "end") rows = rows.filter(([key, item]) => item[field] < rule.value || (item[field] === rule.value && (!rule.key || key <= rule.key)));
    }
    value = Object.fromEntries(rows);
  }
  return value;
}
function snapshot(value, key = null) {
  return { key, val: () => structuredClone(value), exists: () => value != null,
    forEach(callback) { for (const [childKey, child] of Object.entries(value || {})) if (callback(snapshot(child, childKey)) === true) break; },
    child(path) { return snapshot(path.split("/").reduce((node, part) => node?.[part], value) ?? null); } };
}
export async function get(target) { return snapshot(valueFor(target), target.key); }
export function onValue(target, callback) {
  let stopped = false, previous;
  const publish = () => { if (stopped) return; const value = valueFor(target), encoded = JSON.stringify(value); if (encoded === previous) return; previous = encoded; queueMicrotask(() => { if (!stopped) callback(snapshot(value, target.key)); }); };
  listeners.add(publish); publish(); return () => { stopped = true; listeners.delete(publish); };
}
export function push(target) { return ref(db, `${target.path}/demo-${crypto.randomUUID()}`); }
export async function set(target, value) { writeDemo(target.path, value); }
export async function remove(target) { writeDemo(target.path, null); }
export async function update(target, values) { for (const [key, value] of Object.entries(values)) writeDemo([target.path, key].filter(Boolean).join("/"), value, false); notifyDemo(); }
export async function runTransaction(target, callback) { const next = callback(structuredClone(readDemo(target.path))); if (next === undefined) return { committed: false, snapshot: await get(target) }; writeDemo(target.path, next); return { committed: true, snapshot: await get(target) }; }
export function onDisconnect() { return { remove: async () => {}, cancel: async () => {} }; }
export const serverTimestamp = () => Date.now();
