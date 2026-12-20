export function getHomepageSelection(items, maximum) {
  const hasSelection = items.some(
    (item) => typeof item.showOnHomepage === "boolean",
  );
  const selectedItems = hasSelection
    ? items.filter((item) => item.showOnHomepage === true)
    : items.slice(0, maximum);

  return selectedItems
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const leftOrder = Number.isFinite(left.item.homepageOrder)
        ? left.item.homepageOrder
        : null;
      const rightOrder = Number.isFinite(right.item.homepageOrder)
        ? right.item.homepageOrder
        : null;

      if (leftOrder === null && rightOrder === null) {
        return left.index - right.index;
      }
      if (leftOrder === null) return 1;
      if (rightOrder === null) return -1;
      return leftOrder - rightOrder || left.index - right.index;
    })
    .slice(0, maximum)
    .map(({ item }) => item);
}
