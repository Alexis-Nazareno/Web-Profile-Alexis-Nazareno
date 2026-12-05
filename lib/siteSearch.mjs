const richTextPrefix = "portfolio-rich-text:v1:";

function extractRichText(node) {
  if (!node || typeof node !== "object") return "";
  if (typeof node.text === "string") return node.text;
  return Array.isArray(node.content)
    ? node.content.map(extractRichText).filter(Boolean).join(" ")
    : "";
}

function plainText(value) {
  if (typeof value !== "string") return "";
  if (value.startsWith(richTextPrefix)) {
    try {
      return plainText(extractRichText(JSON.parse(value.slice(richTextPrefix.length))));
    } catch {
      return "";
    }
  }

  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(?:p|li|h[1-6]|blockquote|div)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value) {
  return plainText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function searchableValues(values) {
  return values
    .flat(Infinity)
    .filter((value) => typeof value === "string" || typeof value === "number")
    .map(plainText)
    .filter(Boolean);
}

function categorySlug(category) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function searchAnchorId(category, itemId) {
  return `site-search-${categorySlug(category)}-${encodeURIComponent(String(itemId))}`;
}

function searchItemHref(path, category, itemId) {
  const route = path.split("#", 1)[0];
  const separator = route.includes("?") ? "&" : "?";
  return `${route}${separator}item=${encodeURIComponent(String(itemId))}#${searchAnchorId(category, itemId)}`;
}

function makeEntry({ id, title, category, description = "", href, fields = [] }) {
  const safeTitle = plainText(title) || category;
  const safeDescription = plainText(description);
  const searchableText = searchableValues([
    safeTitle,
    category,
    safeDescription,
    fields,
  ]).join(" ");

  return {
    id,
    title: safeTitle,
    category,
    description: safeDescription,
    href,
    searchText: normalize(searchableText),
  };
}

function entryForItems(items, category, href, fieldsForItem = () => []) {
  return (Array.isArray(items) ? items : []).map((item, index) => {
    const itemId = item.id ?? index;
    return makeEntry({
      id: `${categorySlug(category)}-${itemId}`,
      title: item.title || `${category} ${index + 1}`,
      category,
      description: item.description || "",
      href:
        item.id == null ? href : searchItemHref(href, category, item.id),
      fields: fieldsForItem(item),
    });
  });
}

export function buildPublicSearchIndex({
  home = {},
  about = {},
  contact = {},
  projects = [],
  experience = [],
  achievements = [],
  workAchievements = [],
  highlights = [],
  memories = [],
  lessons = [],
  feedback = [],
} = {}) {
  const socialFields = [
    ["Facebook", contact.facebookUrl],
    ["Instagram", contact.instagramUrl],
    ["TikTok", contact.tiktokUrl],
    ["LinkedIn", contact.linkedinUrl],
    ["GitHub", contact.githubUrl],
    ["YouTube", contact.youtubeUrl],
    ["X Twitter", contact.twitterUrl],
    ["Threads", contact.threadsUrl],
    ["Pinterest", contact.pinterestUrl],
    ["Discord", contact.discordUrl],
    ["Reddit", contact.redditUrl],
    ["Bluesky", contact.blueskyUrl],
    ["Mastodon", contact.mastodonUrl],
    ["Snapchat", contact.snapchatUrl],
    ["Telegram", contact.telegramUrl],
    ["WhatsApp", contact.whatsappUrl],
    ["Twitch", contact.twitchUrl],
    ["Spotify", contact.spotifyUrl],
    ["Behance", contact.behanceUrl],
    ["Dribbble", contact.dribbbleUrl],
  ].flat();

  const projectEntries = entryForItems(
    projects,
    "Project",
    "/projects",
    (item) => [
      item.technologies,
      item.category,
      item.liveUrl,
      item.sourceUrl,
      ...(Array.isArray(item.images) ? item.images.map((image) => image?.name) : []),
    ],
  );
  const experienceEntries = entryForItems(
    experience,
    "Experience",
    "/about",
    (item) => [
      item.organization,
      item.date,
      item.startDate,
      item.endDate,
      item.organizationLogo?.name,
    ],
  );
  const achievementEntries = entryForItems(
    achievements,
    "Training & Certificate",
    "/achievements",
    (item) => [
      item.organization,
      item.date,
      ...(Array.isArray(item.images) ? item.images.map((image) => image?.name) : []),
    ],
  );
  const workAchievementEntries = entryForItems(
    workAchievements.filter((item) => item.document?.url),
    "Work Achievement",
    "/work-achievements",
    (item) => [item.organization, item.date, item.document?.name],
  );
  const highlightEntries = entryForItems(
    highlights,
    "Holiday & Event",
    "/",
    (item) => [
      item.kind,
      item.significance,
      item.startsAt,
      item.endsAt,
      item.image?.name,
    ],
  );
  const memoryEntries = entryForItems(
    memories,
    "Work Memory",
    "/work-memories",
    (item) => [
      item.organization,
      item.date,
      ...(Array.isArray(item.images) ? item.images.map((image) => image?.name) : []),
    ],
  );
  const lessonEntries = entryForItems(
    lessons,
    "Work Lesson",
    "/work-lessons",
    (item) => [item.organization],
  );
  const feedbackEntries = entryForItems(
    (Array.isArray(feedback) ? feedback : []).map((item) => ({
      ...item,
      title: item.title || item.name,
      description: item.description || item.message,
    })),
    "Feedback",
    "/",
    (item) => [item.name, item.role],
  );

  return [
    makeEntry({
      id: "profile",
      title: home.name || "Portfolio",
      category: "Profile",
      description: home.headline || "Personal portfolio and professional profile.",
      href: "/",
      fields: [home.resume?.name, "Personal portfolio"],
    }),
    makeEntry({
      id: "about",
      title: "About",
      category: "Profile",
      description:
        about.bio ||
        "Turning ideas into practical solutions through experience, education, and skills.",
      href: "/about",
      fields: [
        about.position,
        about.education,
        about.location,
        ...(Array.isArray(about.skills) ? about.skills : []),
        ...(Array.isArray(about.details)
          ? about.details.flatMap((detail) => [detail?.label, detail?.value])
          : []),
        ...(Array.isArray(about.photos)
          ? about.photos.map((photo) => photo?.name)
          : []),
      ],
    }),
    makeEntry({
      id: "contact",
      title: "Contact",
      category: "Contact",
      description:
        "Send a message about a project, job opportunity, collaboration, suggestion, or other request.",
      href: "/contact",
      fields: [
        contact.email,
        contact.location,
        contact.website,
        "Let's talk",
        socialFields,
      ],
    }),
    makeEntry({
      id: "projects-page",
      title: "Projects",
      category: "Page",
      description:
        "Selected product, web, and integration projects built around real needs.",
      href: "/projects",
      fields: projectEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "experience-page",
      title: "Professional Experience",
      category: "Page",
      description: "Work history, roles, organizations, and professional experience.",
      href: "/about#experience",
      fields: experienceEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "training-page",
      title: "Training & Certificates",
      category: "Page",
      description: "Courses and certifications for continued learning and growth.",
      href: "/achievements",
      fields: achievementEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "work-achievements-page",
      title: "Work Achievements",
      category: "Page",
      description: "Published work milestones and supporting documents.",
      href: "/work-achievements",
      fields: workAchievementEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "work-memories-page",
      title: "Work Memories",
      category: "Page",
      description: "Published photo albums, people, celebrations, and work milestones.",
      href: "/work-memories",
      fields: memoryEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "work-lessons-page",
      title: "Work Lessons",
      category: "Page",
      description: "Reflections on work, adapting, teamwork, and lessons learned.",
      href: "/work-lessons",
      fields: lessonEntries.map((item) => item.title),
    }),
    makeEntry({
      id: "feedback-page",
      title: "Feedback",
      category: "Page",
      description: "Published testimonials and feedback from people I've worked with.",
      href: "/#feedback",
      fields: feedbackEntries.map((item) => item.title),
    }),
    ...projectEntries,
    ...experienceEntries,
    ...achievementEntries,
    ...workAchievementEntries,
    ...highlightEntries,
    ...memoryEntries,
    ...lessonEntries,
    ...feedbackEntries,
  ];
}

export function searchPublicSite(index, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];

  return index
    .map((entry) => {
      if (!terms.every((term) => entry.searchText.includes(term))) return null;

      const score = terms.reduce((total, term) => {
        if (normalize(entry.title).includes(term)) return total + 8;
        if (normalize(entry.category).includes(term)) return total + 4;
        return total + 1;
      }, 0);

      return { ...entry, score };
    })
    .filter(Boolean)
    .sort(
      (left, right) =>
        right.score - left.score || left.title.localeCompare(right.title),
    )
    .map(({ searchText, score, ...entry }) => entry);
}
