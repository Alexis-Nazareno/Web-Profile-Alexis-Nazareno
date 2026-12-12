import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPortfolioContext,
  MAX_PORTFOLIO_CONTEXT_CHARS,
} from "./portfolioChatContext.mjs";

test("includes published experience beyond the first six items", () => {
  const experience = Array.from({ length: 8 }, (_, index) => ({
    title: `Role ${index + 1}`,
    organization: `Company ${index + 1}`,
    date: `${2018 + index} – Present`,
    description: `Published work details ${index + 1}`,
  }));
  const context = buildPortfolioContext({ experience });

  assert.match(context, /Company: Company 1/);
  assert.match(context, /Company: Company 8/);
  assert.match(context, /Dates: 2025 – Present/);
  assert.match(context, /Published work details 8/);
});

test("keeps experience and published profile details when the bio is long", () => {
  const context = buildPortfolioContext({
    about: {
      bio: "Long public bio ".repeat(1_000),
      details: [{ label: "Age", value: "25" }],
      skills: ["JavaScript", "React"],
    },
    experience: [
      {
        title: "Software Engineer",
        organization: "Published Company",
        date: "Jan 2022 – Present",
      },
    ],
    projects: [{ title: "Published Project", technologies: ["Next.js"] }],
    achievements: [{ title: "Published Certificate" }],
    workAchievements: [{ title: "Published Work Achievement" }],
    highlights: [{ title: "Published Highlight" }],
  });

  assert.match(context, /Company: Published Company/);
  assert.match(context, /Age: 25/);
  assert.match(context, /Skills: JavaScript, React/);
  assert.match(context, /Published Project/);
  assert.match(context, /Published Certificate/);
  assert.match(context, /Published Work Achievement/);
  assert.match(context, /Published Highlight/);
});

test("calculates current tenure from published dates and the current Manila date", () => {
  const context = buildPortfolioContext({
    experience: [
      {
        title: "Package App Development Analyst",
        organization: "Accenture Inc.",
        startDate: "2024-11",
        endDate: "",
        isCurrent: true,
        date: "November 2024",
        datePrecision: "month",
      },
    ],
    asOfDate: new Date("2026-12-12T10:00:00.000Z"),
  });

  assert.match(context, /Dates: Nov 2024 – Present/);
  assert.match(
    context,
    /Approximate tenure: 2 years and 1 month as of Dec 2026 \(month-level dates\)/,
  );
});

test("provides exact training totals and organization counts with all titles", () => {
  const achievements = Array.from({ length: 59 }, (_, index) => ({
    title: `Published certificate ${index + 1}`,
    organization: index < 11 ? "Accenture Inc." : "Other Organization",
    date: "November 2026",
  }));
  const context = buildPortfolioContext({ achievements });

  assert.match(context, /Exact published total: 59 training and certificate records/);
  assert.match(context, /Accenture Inc\.: 11/);
  assert.match(context, /Published certificate 59/);
  assert.ok(context.length <= MAX_PORTFOLIO_CONTEXT_CHARS);
});

test("keeps work achievements separate from highlights and training", () => {
  const context = buildPortfolioContext({
    achievements: [{ title: "Published certificate" }],
    workAchievements: [
      { title: "Bounded Autonomy and Guardrails with Claude and Claude Code" },
      { title: "Harness Engineering with Claude and Claude Code" },
    ],
    highlights: [{ title: "Graduation Day" }, { title: "Mga Pagdiriwang at Tradisyon" }],
  });
  const workAchievementStart = context.indexOf("Published work achievements:");
  const highlightsStart = context.indexOf(
    "Published highlights (separate category):",
  );
  const workAchievementSection = context.slice(
    workAchievementStart,
    highlightsStart,
  );

  assert.match(workAchievementSection, /Exact published work-achievements total: 2/);
  assert.match(workAchievementSection, /Bounded Autonomy/);
  assert.doesNotMatch(workAchievementSection, /Graduation Day|Tradisyon|certificate/i);
  assert.match(context.slice(highlightsStart), /Graduation Day/);
});
