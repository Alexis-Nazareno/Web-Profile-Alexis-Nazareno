import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPublicSearchIndex,
  searchPublicSite,
} from "./siteSearch.mjs";

test("indexes matching public profile and published content", () => {
  const index = buildPublicSearchIndex({
    home: { name: "Alexis Nazareno", headline: "Software Engineer" },
    about: {
      bio: "Builds useful digital products.",
      skills: ["JavaScript", "Accessibility"],
    },
    projects: [
      {
        id: "portfolio",
        title: "Portfolio Website",
        description: "<p>Responsive React application</p>",
        technologies: ["React", "Next.js"],
      },
    ],
    feedback: [{ id: "review", name: "Taylor", role: "Engineer", message: "Great work" }],
  });

  const projectResult = searchPublicSite(index, "next.js responsive").find(
    (result) => result.id === "project-portfolio",
  );
  assert.ok(projectResult);
  assert.equal(
    projectResult.href,
    "/projects?item=portfolio#site-search-project-portfolio",
  );
  assert.ok(searchPublicSite(index, "accessibility").some(
    (result) => result.id === "about",
  ));
  assert.ok(searchPublicSite(index, "great work").some(
    (result) => result.id === "feedback-review",
  ));
  assert.equal(
    searchPublicSite(index, "great work").find(
      (result) => result.id === "feedback-review",
    ).href,
    "/?item=review#site-search-feedback-review",
  );
});

test("searches rich text values without exposing CRM data", () => {
  const index = buildPublicSearchIndex({
    projects: [
      {
        id: "rich",
        title: "Rich description",
        description:
          'portfolio-rich-text:v1:{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Community &amp; accessibility"}]}]}',
      },
    ],
    draftProjects: [{ id: "private-draft", title: "Confidential CRM draft" }],
    contactInbox: [{ id: "private-message", message: "Private CRM request" }],
  });

  const richResult = searchPublicSite(index, "community accessibility").find(
    (result) => result.id === "project-rich",
  );
  assert.ok(richResult);
  assert.equal(richResult.description, "Community & accessibility");
  assert.equal(searchPublicSite(index, "confidential").length, 0);
  assert.equal(searchPublicSite(index, "private request").length, 0);
});

test("matches every query term and ranks title matches first", () => {
  const index = buildPublicSearchIndex({
    projects: [
      { id: "body", title: "Unrelated app", description: "Accessibility tools" },
      { id: "title", title: "Accessibility project", description: "Useful app" },
    ],
  });

  const results = searchPublicSite(index, "accessibility useful");
  assert.equal(results[0].id, "project-title");
  assert.equal(results.some((result) => result.id === "project-body"), false);
  assert.deepEqual(searchPublicSite(index, "   "), []);
});
