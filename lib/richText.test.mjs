import assert from "node:assert/strict";
import test from "node:test";
import { markdownToHtml } from "./richText.js";

test("renders markdown headings as formatted headings", () => {
  assert.equal(
    markdownToHtml("### **Mga Posibleng Fix (Troubleshooting)**"),
    "<h3><strong>Mga Posibleng Fix (Troubleshooting)</strong></h3>",
  );
});

test("escapes HTML inside markdown headings", () => {
  assert.equal(
    markdownToHtml("### <script>alert(1)</script>"),
    "<h3>&lt;script&gt;alert(1)&lt;/script&gt;</h3>",
  );
});
