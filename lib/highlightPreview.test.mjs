import test from "node:test";
import assert from "node:assert/strict";
import {
  createHighlightPreview,
  HIGHLIGHT_PREVIEW_STORAGE_KEY,
  readHighlightPreview,
} from "./highlightPreview.mjs";

test("highlight preview includes display fields without changing its schedule", () => {
  const item = {
    id: "new-year",
    kind: "holiday",
    title: "New Year",
    startsAt: "2027-01-01T00:00",
    endsAt: "2027-01-01T23:59",
    published: false,
    order: 4,
    image: { url: "https://example.com/poster.png" },
  };

  assert.deepEqual(createHighlightPreview(item), {
    id: "new-year",
    kind: "holiday",
    title: "New Year",
    link: "",
    startsAt: "2027-01-01T00:00",
    endsAt: "2027-01-01T23:59",
    description: "",
    significance: "",
    image: { url: "https://example.com/poster.png" },
  });
});

test("highlight preview is available only for its matching homepage preview link", () => {
  const preview = createHighlightPreview({ id: "new-year", kind: "holiday" });
  const storage = {
    getItem: (key) =>
      key === HIGHLIGHT_PREVIEW_STORAGE_KEY ? JSON.stringify(preview) : null,
  };

  assert.deepEqual(readHighlightPreview(storage, "new-year"), preview);
  assert.equal(readHighlightPreview(storage, "other-event"), null);
});
