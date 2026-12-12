import { isRichTextValue, parseRichTextDocument } from "./richText.js";
import {
  formatExperienceDateRange,
  parseExperienceDateRange,
} from "./experienceDates.js";

export const MAX_PORTFOLIO_CONTEXT_CHARS = 24_000;

function plainText(value, maxLength = 1_200) {
  if (typeof value !== "string") return "";
  let text = value;

  if (isRichTextValue(value)) {
    const document = parseRichTextDocument(value);
    if (!document) return "";
    const collectText = (node) => {
      if (node.type === "text") return node.text || "";
      if (node.type === "hardBreak") return "\n";
      return (node.content || []).map(collectText).join(" ");
    };
    text = collectText(document);
  } else {
    text = text.replace(/<[^>]*>/g, " ");
  }

  return text.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function listText(value, maxLength = 600) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string")
      .join(", ")
      .slice(0, maxLength);
  }
  return plainText(value, maxLength);
}

function getManilaMonth(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    timeZone: "Asia/Manila",
    year: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { index: year * 12 + month - 1, label: `${new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "Asia/Manila",
    year: "numeric",
  }).format(date)}` };
}

function monthIndex(value, isEnd = false) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  const monthDate = normalized.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (monthDate) {
    return Number(monthDate[1]) * 12 + Number(monthDate[2]) - 1;
  }
  const yearDate = normalized.match(/^(\d{4})$/);
  if (yearDate) {
    return Number(yearDate[1]) * 12 + (isEnd ? 11 : 0);
  }
  return null;
}

function formatDuration(months) {
  if (months <= 0) return "less than one month";
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const parts = [];
  if (years) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (remainingMonths) {
    parts.push(
      `${remainingMonths} ${remainingMonths === 1 ? "month" : "months"}`,
    );
  }
  return parts.join(" and ");
}

function getExperienceDates(item, currentMonth) {
  const parsedDate = item.startDate
    ? null
    : parseExperienceDateRange(item.date);
  const startDate = item.startDate || parsedDate?.startDate || "";
  const endDate = item.endDate || parsedDate?.endDate || "";
  const isCurrent = item.isCurrent ?? !endDate;
  const startMonth = monthIndex(startDate);
  const endMonth = isCurrent ? currentMonth.index : monthIndex(endDate, true);
  const formattedDateRange = formatExperienceDateRange({
    ...item,
    startDate,
    endDate,
    isCurrent,
    datePrecision: item.datePrecision || parsedDate?.datePrecision,
  });

  if (startMonth === null || endMonth === null || endMonth < startMonth) {
    return { dateRange: formattedDateRange, tenure: "" };
  }

  const duration = formatDuration(endMonth - startMonth);
  const precision =
    item.datePrecision === "year" || parsedDate?.datePrecision === "year"
      ? "year-level dates; estimate is rough"
      : "month-level dates";
  const asOf = isCurrent ? ` as of ${currentMonth.label}` : "";
  return {
    dateRange: formattedDateRange,
    tenure: `Approximate tenure: ${duration}${asOf} (${precision})`,
  };
}

function formatExperience(item, descriptionLimit, currentMonth) {
  const { dateRange, tenure } = getExperienceDates(item, currentMonth);

  return [
    `Role: ${plainText(item.title, 120) || "Not specified"}`,
    item.organization
      ? `Company: ${plainText(item.organization, 120)}`
      : "",
    dateRange ? `Dates: ${plainText(dateRange, 100)}` : "",
    tenure,
    item.description
      ? `Details: ${plainText(item.description, descriptionLimit)}`
      : "",
  ]
    .filter(Boolean)
    .join(" | ");
}

function formatPublishedItems(items, descriptionLimit = 350) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      const title =
        plainText(item.title, 160) ||
        plainText(item.name, 160) ||
        plainText(item.label, 160);
      const technologies = listText(item.technologies, 300);
      return [
        title ? `Title: ${title}` : "",
        item.organization
          ? `Organization: ${plainText(item.organization, 120)}`
          : "",
        item.date ? `Date: ${plainText(item.date, 100)}` : "",
        technologies ? `Technologies: ${technologies}` : "",
        item.description
          ? `Details: ${plainText(item.description, descriptionLimit)}`
          : "",
      ]
        .filter(Boolean)
        .join(" | ");
    })
    .filter(Boolean);
}

function formatTrainingItems(items) {
  if (!Array.isArray(items) || items.length === 0) return [];

  const countsByOrganization = new Map();
  for (const item of items) {
    const organization =
      plainText(item.organization, 100) || "Organization not specified";
    countsByOrganization.set(
      organization,
      (countsByOrganization.get(organization) || 0) + 1,
    );
  }

  const organizationCounts = [...countsByOrganization]
    .map(([organization, count]) => `${organization}: ${count}`)
    .join("; ");
  const titles = items.map((item, index) => {
    const title =
      plainText(item.title, 140) ||
      plainText(item.name, 140) ||
      "Untitled training or certificate";
    const organization = plainText(item.organization, 100);
    const date = plainText(item.date, 60);
    return [
      `${index + 1}. ${title}`,
      organization ? `Organization: ${organization}` : "",
      date ? `Date: ${date}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
  });

  return [
    `Exact published total: ${items.length} training and certificate records.`,
    `Exact count by organization: ${organizationCounts}.`,
    "Published titles:",
    ...titles,
  ];
}

function formatWorkAchievementItems(items) {
  if (!Array.isArray(items)) return [];
  return [
    `Exact published work-achievements total: ${items.length}.`,
    "Only the following records count as work achievements:",
    ...items.map((item, index) => {
      const title =
        plainText(item.title, 160) ||
        plainText(item.name, 160) ||
        "Untitled work achievement";
      const organization = plainText(item.organization, 100);
      const date = plainText(item.date, 60);
      return [
        `${index + 1}. ${title}`,
        organization ? `Organization: ${organization}` : "",
        date ? `Date: ${date}` : "",
        item.description
          ? `Details: ${plainText(item.description, 180)}`
          : "",
      ]
        .filter(Boolean)
        .join(" | ");
    }),
  ];
}

function formatHighlightItems(items) {
  if (!Array.isArray(items)) return [];
  return [
    `Exact published highlights total: ${items.length}.`,
    ...items.map((item) =>
      [
        plainText(item.title, 140),
        plainText(item.kind, 60) ? `Type: ${plainText(item.kind, 60)}` : "",
        plainText(item.date, 60),
        plainText(item.significance, 180),
      ]
        .filter(Boolean)
        .join(" | "),
    ),
  ];
}

function section(label, content, maxLength) {
  const heading = `${label}:\n`;
  const body = Array.isArray(content) ? content.filter(Boolean).join("\n") : content;
  if (!body) return "";
  return `${heading}${body}`.slice(0, maxLength);
}

export function buildPortfolioContext({
  home = {},
  about = {},
  experience = [],
  projects = [],
  achievements = [],
  workAchievements = [],
  highlights = [],
  asOfDate = new Date(),
} = {}) {
  const currentMonth = getManilaMonth(asOfDate);
  const identity = [
    home.name ? `Name: ${plainText(home.name, 160)}` : "",
    home.headline ? `Headline: ${plainText(home.headline, 240)}` : "",
    about.position ? `Current position: ${plainText(about.position, 240)}` : "",
  ].filter(Boolean);

  const experienceItems = Array.isArray(experience) ? experience : [];
  const descriptionLimit = Math.max(
    120,
    Math.min(450, Math.floor(4_000 / Math.max(experienceItems.length, 1))),
  );
  const workHistory = experienceItems.map((item) =>
    formatExperience(item, descriptionLimit, currentMonth),
  );

  const profileDetails = [
    about.education ? `Education: ${plainText(about.education, 400)}` : "",
    about.location ? `Location: ${plainText(about.location, 160)}` : "",
    about.bio ? `About: ${plainText(about.bio, 1_000)}` : "",
    Array.isArray(about.details)
      ? about.details
          .map((detail) => {
            const label = plainText(detail?.label, 100);
            const value = plainText(detail?.value, 240);
            return label && value ? `${label}: ${value}` : "";
          })
          .filter(Boolean)
          .join("\n")
      : "",
    Array.isArray(about.skills)
      ? `Skills: ${listText(about.skills, 1_000)}`
      : "",
  ].filter(Boolean);

  return [
    section("Published profile", identity, 700),
    section("Published professional experience", workHistory, 6_000),
    section("Published profile details", profileDetails, 2_000),
    section("Published projects", formatPublishedItems(projects, 220), 2_500),
    section("Published training and certificates", formatTrainingItems(achievements), 10_000),
    section(
      "Published work achievements",
      formatWorkAchievementItems(workAchievements),
      1_500,
    ),
    section(
      "Published highlights (separate category)",
      formatHighlightItems(highlights),
      500,
    ),
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_PORTFOLIO_CONTEXT_CHARS);
}
