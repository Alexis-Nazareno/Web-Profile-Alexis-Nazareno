import assert from "node:assert/strict";
import test from "node:test";
import { getHomepageSelection } from "./homepageSelection.mjs";

test("defaults to the first items up to the homepage limit", () => {
  const items = Array.from({ length: 7 }, (_, index) => ({
    id: `item-${index + 1}`,
  }));

  assert.deepEqual(
    getHomepageSelection(items, 6).map((item) => item.id),
    ["item-1", "item-2", "item-3", "item-4", "item-5", "item-6"],
  );
});

test("uses the chosen homepage positions instead of collection order", () => {
  const items = [
    { id: "last", showOnHomepage: true, homepageOrder: 3 },
    { id: "hidden", showOnHomepage: false },
    { id: "first", showOnHomepage: true, homepageOrder: 1 },
    { id: "second", showOnHomepage: true, homepageOrder: 2 },
  ];

  assert.deepEqual(
    getHomepageSelection(items, 6).map((item) => item.id),
    ["first", "second", "last"],
  );
});
