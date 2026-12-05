const draftSections = [
  ["projects", "Projects"],
  ["experience", "Experience"],
  ["achievements", "Training & Certificates"],
  ["workAchievements", "Work Achievements"],
  ["memories", "Work Memories"],
  ["lessons", "Work Lessons"],
];

export function getAdminNotifications({
  sections = {},
  items = {},
  feedback = [],
  contactRequests = [],
} = {}) {
  const notifications = [];

  for (const [section, label] of [
    ["home", "Home"],
    ["about", "About"],
    ["contact", "Contact"],
  ]) {
    if (sections[section]?.status === "draft") {
      notifications.push({
        id: `draft:${section}`,
        type: "draft",
        section,
        title: `${label} draft needs review`,
        description: "Saved changes are waiting to be published.",
      });
    }
  }

  for (const item of feedback) {
    if (["published", "unpublished"].includes(item.status)) continue;
    notifications.push({
      id: `feedback:${item.id}`,
      type: "feedback",
      section: "feedback",
      title: `Feedback from ${item.name || "Anonymous"}`,
      description: item.message || "New feedback is waiting for review.",
    });
  }

  for (const item of contactRequests) {
    if (item.status === "handled") continue;
    notifications.push({
      id: `contact:${item.id}`,
      type: "contact",
      section: "contact",
      title: `Contact request from ${item.name || "Someone"}`,
      description: item.subject || item.message || "New contact request needs a response.",
    });
  }

  for (const [section, label] of draftSections) {
    for (const item of items[section] || []) {
      if (item.status !== "draft") continue;
      notifications.push({
        id: `draft:${section}:${item.id}`,
        type: "draft",
        section,
        targetSection: section,
        targetId: item.id,
        title: item.title?.trim() || `Untitled ${label} draft`,
        description: `Saved draft in ${label} is waiting to be reviewed.`,
      });
    }
  }

  for (const item of items.highlights || []) {
    if (item.status !== "draft") continue;
    notifications.push({
      id: `draft:highlights:${item.id}`,
      type: "draft",
      section: "home",
      targetSection: "highlights",
      targetId: item.id,
      title: item.title?.trim() || "Untitled event draft",
      description: "Saved event or holiday draft is waiting to be published.",
    });
  }

  const typeOrder = { feedback: 0, contact: 1, draft: 2 };
  return notifications.sort(
    (left, right) => typeOrder[left.type] - typeOrder[right.type],
  );
}
