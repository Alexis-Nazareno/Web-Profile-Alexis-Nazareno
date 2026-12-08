export const HIGHLIGHT_PREVIEW_STORAGE_KEY = "admin-highlight-preview";

export function createHighlightPreview(item = {}) {
  return {
    id: item.id,
    kind: item.kind === "holiday" ? "holiday" : "event",
    title: typeof item.title === "string" ? item.title : "",
    link: typeof item.link === "string" ? item.link : "",
    startsAt: typeof item.startsAt === "string" ? item.startsAt : "",
    endsAt: typeof item.endsAt === "string" ? item.endsAt : "",
    description:
      typeof item.description === "string" ? item.description : "",
    significance:
      typeof item.significance === "string" ? item.significance : "",
    image: item.image && typeof item.image === "object" ? item.image : null,
  };
}

export function readHighlightPreview(storage, id) {
  const savedPreview = storage.getItem(HIGHLIGHT_PREVIEW_STORAGE_KEY);
  if (!savedPreview) return null;

  const preview = JSON.parse(savedPreview);
  if (
    !preview ||
    typeof preview !== "object" ||
    preview.id !== id ||
    !["holiday", "event"].includes(preview.kind)
  ) {
    return null;
  }

  return preview;
}
