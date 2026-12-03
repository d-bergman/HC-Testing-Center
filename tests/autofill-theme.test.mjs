import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
test("autofill uses the theme background and retains readable text and a focus ring", async () => {
  const main = await readFile(new URL("../assets/css/main.css", import.meta.url), "utf8");
  const theme = await readFile(new URL("../assets/css/session.css", import.meta.url), "utf8");
  assert.match(main, /\.form-control:is\(:autofill, :-webkit-autofill\)/);
  assert.match(main, /-webkit-text-fill-color: var\(--text\)/);
  assert.match(main, /inset 0 0 0 1000px var\(--field-background\), var\(--field-focus-ring/);
  assert.match(theme, /html\[data-theme="winter"\] \.form-control[^\n]*--field-background: #111c2b/);
});
