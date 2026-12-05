import test from "node:test";
import assert from "node:assert/strict";
import { getAdminNotifications } from "./adminNotifications.mjs";

test("builds notifications only for items that still need action", () => {
  const notifications = getAdminNotifications({
    sections: {
      about: { status: "draft" },
      contact: { status: "published" },
    },
    feedback: [
      { id: "pending", name: "Alexis", message: "Please review." },
      { id: "published", status: "published" },
      { id: "unpublished", status: "unpublished" },
    ],
    contactRequests: [
      { id: "new-contact", name: "Alexis", subject: "Creating Portfolio" },
      { id: "handled-contact", name: "Other", status: "handled" },
    ],
    items: {
      projects: [
        { id: "draft-project", title: "New project", status: "draft" },
        { id: "live-project", title: "Live project", status: "published", published: true },
      ],
      highlights: [
        {
          id: "draft-event",
          title: "Draft event",
          status: "draft",
          startsAt: "2026-12-05T15:00",
          endsAt: "2026-12-05T16:00",
        },
        {
          id: "upcoming-event",
          title: "Upcoming event",
          status: "published",
          published: true,
          startsAt: "2026-12-05T15:00",
          endsAt: "2026-12-05T16:00",
        },
        {
          id: "past-event",
          title: "Past event",
          status: "published",
          published: true,
          startsAt: "2026-11-30T15:00",
          endsAt: "2026-11-30T16:00",
        },
      ],
    },
  });

  assert.deepEqual(
    notifications.map(({ id }) => id),
    [
      "feedback:pending",
      "contact:new-contact",
      "draft:about",
      "draft:projects:draft-project",
      "draft:highlights:draft-event",
    ],
  );
  assert.equal(notifications[3].section, "projects");
  assert.equal(notifications[3].targetId, "draft-project");
  assert.equal(notifications.some(({ id }) => id === "scheduled:upcoming-event"), false);
  assert.equal(notifications[1].section, "contact");
});

test("publishing a scheduled event clears its action notification", () => {
  const event = {
    id: "new-years-day",
    title: "New Year's Day",
    startsAt: "2027-01-01T00:00",
    endsAt: "2027-01-01T23:59",
  };
  const draftNotifications = getAdminNotifications({
    items: { highlights: [{ ...event, status: "draft", published: false }] },
  });
  const publishedNotifications = getAdminNotifications({
    items: { highlights: [{ ...event, status: "published", published: true }] },
  });

  assert.equal(
    draftNotifications.some(({ id }) => id === "draft:highlights:new-years-day"),
    true,
  );
  assert.equal(
    publishedNotifications.some(({ title }) => title === "New Year's Day"),
    false,
  );
});
