"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import PortfolioImage from "../components/PortfolioImage";
import AccessibleDropdown from "../components/AccessibleDropdown";
import AdminFieldLabel from "../components/AdminFieldLabel";
import { usePortfolio } from "../components/PortfolioProvider";
import MonthPicker from "../components/MonthPicker";
import ManilaDateTimePicker from "../components/ManilaDateTimePicker";
import RichTextEditor from "../components/RichTextEditor";
import VantaBirdsBackground from "../components/VantaBirdsBackground";
import BulkContentImport from "./BulkContentImport";
import PortfolioChatbot from "../components/PortfolioChatbot";
import {
  deleteContent,
  getHighlightPublishIssue,
  publishCvStarterContent,
  publishDraft,
  publishHighlightDrafts,
  saveHomepageSelection,
  saveDraft,
  saveImportedDrafts,
  unpublishDraft,
} from "../../lib/contentAdmin";
import { getHomepageSelection } from "../../lib/homepageSelection.mjs";
import {
  MAX_ABOUT_PHOTO_FILE_SIZE_BYTES,
  MAX_ABOUT_PHOTO_FILE_SIZE_MB,
  uploadCloudinaryFiles,
} from "../../lib/cloudinaryClient";
import { certificateFileAccept, isCertificateFile } from "../../lib/certificateFiles.mjs";
import { splitTrainingAndWorkAchievements } from "../../lib/workAchievements.mjs";
import { adminUid, auth, db, isFirebaseConfigured } from "../../lib/firebase";
import { MAX_MEMORY_IMAGES } from "../../lib/workMemories.mjs";
import { socialPlatforms } from "../../lib/socialLinks.mjs";
import {
  MAX_ABOUT_PHOTOS,
  defaultAbout,
  defaultContact,
  defaultHome,
} from "../../lib/portfolio";
import {
  formatExperienceDateRange,
  parseExperienceDateRange,
} from "../../lib/experienceDates";
import {
  formatManilaSchedule,
  getHighlightSchedule,
  isHighlightEnded,
} from "../../lib/highlightSchedule.mjs";
import { getAdminNotifications } from "../../lib/adminNotifications.mjs";
import {
  createHighlightPreview,
  HIGHLIGHT_PREVIEW_STORAGE_KEY,
  readHighlightPreview,
} from "../../lib/highlightPreview.mjs";

const defaultSections = {
  home: { ...defaultHome, published: false },
  about: { ...defaultAbout, published: false },
  contact: { ...defaultContact, published: false },
};

const tabs = [
  ["home", "Home"],
  ["about", "About"],
  ["contact", "Contact"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["achievements", "Training & Certificates"],
  ["workAchievements", "Work Achievements"],
  ["memories", "Work Memories"],
  ["lessons", "Work Lessons"],
  ["feedback", "Feedback"],
];

const ADMIN_TAB_QUERY_KEY = "tab";

const sectionOptions = tabs.map(([value, label]) => ({ value, label }));

const itemLabels = {
  projects: "Project",
  experience: "Experience",
  achievements: "Training / Certificate",
  workAchievements: "Work achievement",
  highlights: "Holiday / event",
  memories: "Memory album",
  lessons: "Work lesson",
};
const ORGANIZATION_SUGGESTIONS = [
  "Accenture Inc.",
  "Pragmanila Solution Inc.",
];
const BRAND_ICON_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const manilaDayFormatter = new Intl.DateTimeFormat("en-PH", {
  weekday: "long",
  timeZone: "Asia/Manila",
});
const manilaClockFormatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});
const manilaDateFormatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const MANILA_WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=14.5995&longitude=120.9842&current=temperature_2m%2Cweather_code%2Cis_day&temperature_unit=celsius&timezone=Asia%2FManila";
const TRAINING_ORGANIZATION_SUGGESTIONS = [
  ...ORGANIZATION_SUGGESTIONS,
  "ACLC Legarda - TESDA",
  "Pragmanila",
  "Honorio Lopez - TESDA",
  "UDM",
  "TIP - Manila",
  "JASHS",
];

async function fetchManilaWeather(signal) {
  const response = await fetch(MANILA_WEATHER_URL, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo returned HTTP ${response.status}.`);
  }

  const result = await response.json();
  const current = result?.current;
  if (
    !current ||
    typeof current.temperature_2m !== "number" ||
    typeof current.weather_code !== "number"
  ) {
    throw new Error("Open-Meteo returned incomplete current weather data.");
  }

  return {
    temperature: current.temperature_2m,
    weatherCode: current.weather_code,
    isDay: current.is_day === 1,
  };
}

function getWeatherSummary(weatherCode, isDay) {
  if (weatherCode === 0) {
    return { label: isDay ? "Sunny" : "Clear", kind: isDay ? "sun" : "cloud" };
  }
  if (weatherCode === 1) {
    return {
      label: isDay ? "Mostly sunny" : "Mostly clear",
      kind: isDay ? "sun" : "cloud",
    };
  }
  if ([2, 3].includes(weatherCode)) {
    return {
      label: weatherCode === 2 ? "Partly cloudy" : "Cloudy",
      kind: "cloud",
    };
  }
  if ([45, 48].includes(weatherCode)) return { label: "Foggy", kind: "fog" };
  if ([51, 53, 55, 56, 57].includes(weatherCode)) {
    return { label: "Drizzle", kind: "rain" };
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) {
    return { label: "Rainy", kind: "rain" };
  }
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) {
    return { label: "Snow", kind: "cloud" };
  }
  if ([95, 96, 99].includes(weatherCode)) {
    return { label: "Thunderstorms", kind: "storm" };
  }
  return { label: "Conditions unavailable", kind: "cloud" };
}

function WeatherIcon({ kind }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`admin-weather-icon admin-weather-icon--${kind} h-6 w-6 shrink-0 text-[#168e78] dark:text-[#5be0bf]`}
    >
      {kind === "sun" && (
        <>
          <g className="admin-weather-sun-rays">
            <path
              d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
          <circle
            className="admin-weather-sun-core"
            cx="12"
            cy="12"
            r="3.5"
            fill="currentColor"
          />
        </>
      )}
      {kind === "cloud" && (
        <path
          className="admin-weather-cloud"
          d="M7 18h10a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 6.82 8.6 4.75 4.75 0 0 0 7 18Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "fog" && (
        <path
          className="admin-weather-fog"
          d="M5 8h14M3 12h18M6 16h12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {kind === "rain" && (
        <>
          <path
            className="admin-weather-cloud"
            d="M6.5 14.5h11a3.5 3.5 0 0 0 .35-6.98A5 5 0 0 0 8 6.8a4 4 0 0 0-1.5 7.7Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="admin-weather-rain"
            d="m8 17-1 2m5-2-1 2m5-2-1 2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === "storm" && (
        <>
          <path
            className="admin-weather-cloud"
            d="M6.5 14h11a3.5 3.5 0 0 0 .35-6.98A5 5 0 0 0 8 6.3 4 4 0 0 0 6.5 14Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="admin-weather-lightning"
            d="m13 14-3 4h2l-1 3 4-5h-2l1-2Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth=".8"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

function AdminDayClock() {
  const [now, setNow] = useState(null);
  const [weather, setWeather] = useState({ status: "loading" });
  const [weatherRetry, setWeatherRetry] = useState(0);

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const intervalId = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();
    const loadWeather = async () => {
      try {
        const currentWeather = await fetchManilaWeather(controller.signal);
        if (isCurrent) setWeather({ status: "ready", ...currentWeather });
      } catch (weatherError) {
        if (!isCurrent || controller.signal.aborted) return;
        console.error("Could not load current Manila weather:", weatherError);
        setWeather({ status: "error" });
      }
    };

    void loadWeather();
    const intervalId = window.setInterval(() => {
      void loadWeather();
    }, 15 * 60 * 1000);

    return () => {
      isCurrent = false;
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [weatherRetry]);

  const dateLabel = now ? manilaDateFormatter.format(now) : "Today";
  const weatherSummary =
    weather.status === "ready"
      ? getWeatherSummary(weather.weatherCode, weather.isDay)
      : null;

  return (
    <div className="animate-admin-day-overview relative z-10 w-full border-t border-[#dce7e4] pt-3 dark:border-white/10 xl:w-auto xl:max-w-[52%] xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
      <p className="admin-date-label mb-2 text-center text-xs font-bold uppercase tracking-[0.16em] text-[#168e78] dark:text-[#5be0bf] sm:text-sm">
        {dateLabel}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <time
          dateTime={now ? now.toISOString() : undefined}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d5e8e1] bg-white/80 px-3.5 py-2 text-sm font-semibold tabular-nums text-[#36554b] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#21b995]/50 hover:shadow-md dark:border-white/10 dark:bg-white/5 dark:text-white/75 motion-reduce:transform-none motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className="admin-clock-live-dot h-2 w-2 rounded-full bg-[#21b995]"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="h-5 w-5 text-[#168e78] dark:text-[#5be0bf]"
          >
            <circle
              cx="10"
              cy="10"
              r="7.25"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              className="admin-clock-ticking-hand"
              d="M10 10V5.75"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="m10 10 2.8 1.65"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span>{now ? manilaClockFormatter.format(now) : "--:--:-- --"}</span>
          <span className="text-[10px] font-bold tracking-wide text-[#82938b] dark:text-white/40">
            PHT
          </span>
        </time>
        {weather.status === "ready" && weatherSummary ? (
          <div
            aria-label={`${Math.round(weather.temperature)} degrees Celsius, ${weatherSummary.label}, Manila`}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d5e8e1] bg-white/80 px-3.5 py-2 text-sm shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#21b995]/50 hover:shadow-md dark:border-white/10 dark:bg-white/5 motion-reduce:transform-none motion-reduce:transition-none"
          >
            <WeatherIcon kind={weatherSummary.kind} />
            <span className="text-sm font-bold tabular-nums text-[#36554b] dark:text-white/85">
              {Math.round(weather.temperature)}°C
            </span>
            <span className="font-medium text-[#667779] dark:text-white/60">
              {weatherSummary.label} · Manila
            </span>
          </div>
        ) : weather.status === "error" ? (
          <button
            type="button"
            onClick={() => {
              setWeather({ status: "loading" });
              setWeatherRetry((current) => current + 1);
            }}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/70 bg-amber-50/80 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-200/15 dark:bg-amber-300/10 dark:text-amber-200 dark:hover:bg-amber-300/15"
          >
            Weather unavailable · Retry
          </button>
        ) : (
          <div
            role="status"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d5e8e1] bg-white/70 px-3.5 py-2 text-xs font-medium text-[#667779] dark:border-white/10 dark:bg-white/5 dark:text-white/55"
          >
            <span className="admin-clock-live-dot h-2 w-2 rounded-full bg-[#21b995]" />
            Loading Manila weather…
          </div>
        )}
      </div>
    </div>
  );
}

function AdminWelcomeGreeting() {
  const [dayName, setDayName] = useState(null);

  useEffect(() => {
    const updateDay = () => setDayName(manilaDayFormatter.format(new Date()));
    updateDay();
    const intervalId = window.setInterval(updateDay, 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div className="animate-admin-header-center group relative flex min-h-28 items-center justify-between overflow-hidden rounded-3xl border border-[#cfe4dc] bg-gradient-to-br from-[#effaf5] via-white to-[#e6f5f1] p-5 shadow-[0_18px_40px_-28px_rgba(22,142,120,0.42)] transition duration-300 hover:-translate-y-0.5 hover:border-[#21b995]/55 hover:shadow-[0_22px_46px_-26px_rgba(22,142,120,0.45)] dark:border-[#5be0bf]/15 dark:from-[#142b2e] dark:via-[#102127] dark:to-[#123a31] dark:shadow-[0_18px_40px_-28px_rgba(91,224,191,0.2)] sm:p-6 motion-reduce:transform-none motion-reduce:transition-none">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-[#21b995]/10 blur-3xl transition-opacity duration-300 group-hover:opacity-100 dark:bg-[#5be0bf]/10"
      />
      <div className="relative z-10 w-full min-w-0 text-center sm:w-auto sm:text-left">
        <h2 className="text-xl font-extrabold leading-tight tracking-tight text-[#122126] dark:text-white sm:text-2xl lg:text-3xl">
          Welcome back, Alexis!
        </h2>
        <p className="mt-1.5 text-sm font-medium text-[#526c63] dark:text-white/65">
          {dayName ? `Happy ${dayName}!` : "Welcome back!"}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="admin-greeting-sparkle relative z-10 ml-4 hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#cfe4dc] bg-white/75 text-[#168e78] shadow-sm sm:flex dark:border-white/10 dark:bg-white/5 dark:text-[#5be0bf]"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
          <path d="m12 2.5 2.2 6.1 6.3 2.1-6.3 2.2-2.2 6.1-2.1-6.1-6.2-2.2 6.2-2.1L12 2.5Z" />
          <circle cx="19" cy="5" r="1.2" />
          <circle cx="5" cy="19" r="1" />
        </svg>
      </div>
    </div>
  );
}

function getItemLabel(section, item) {
  if (section === "highlights") {
    return item.kind === "holiday" ? "Holiday" : "Event";
  }
  return itemLabels[section];
}

function parseAchievementMonth(value = "") {
  const isoMatch = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value.trim());
  if (isoMatch) return value.trim();

  const namedMatch = /^([a-z]+)\s+(\d{4})$/i.exec(value.trim());
  if (!namedMatch || namedMatch[1].length < 3) return "";

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const monthIndex = monthNames.findIndex((month) =>
    month.toLowerCase().startsWith(namedMatch[1].toLowerCase()),
  );
  return monthIndex < 0
    ? ""
    : `${namedMatch[2]}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function formatAchievementMonth(value) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
  if (!match) return "";
  const [, year, month] = match;
  const monthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(year), Number(month) - 1, 1)));
  return `${monthName} ${year}`;
}

async function deleteFeedbackLikes(database, feedbackId) {
  const likesSnapshot = await getDocs(
    collection(database, "publicFeedback", feedbackId, "likes"),
  );

  for (let index = 0; index < likesSnapshot.docs.length; index += 450) {
    const batch = writeBatch(database);
    likesSnapshot.docs
      .slice(index, index + 450)
      .forEach((like) => batch.delete(like.ref));
    await batch.commit();
  }
}

const newItem = (section, order) => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  ...(section === "projects"
    ? { liveUrl: "", sourceUrl: "", technologies: [] }
    : section === "experience"
      ? {
          startDate: "",
          endDate: "",
        isCurrent: true,
          organization: "",
          organizationLogo: null,
        }
      : section === "highlights"
        ? {
            kind: "event",
            date: "",
            startsAt: "",
            endsAt: "",
            link: "",
            image: null,
            significance: "",
          }
      : { date: "", organization: "" }),
  images: [],
  ...(section === "workAchievements" ? { contentType: "workAchievement", document: null } : {}),
  published: false,
  status: "unsaved",
  order,
});

export default function AdminPage() {
  const { home: siteHome, branding } = usePortfolio();
  const brandIconInputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sections, setSections] = useState(defaultSections);
  const [adminDataLoading, setAdminDataLoading] = useState({
    sections: true,
    projects: true,
    experience: true,
    achievements: true,
  });
  const [items, setItems] = useState({
    experience: [],
    projects: [],
    achievements: [],
    workAchievements: [],
    highlights: [],
    memories: [],
    lessons: [],
  });
  const [workContentErrors, setWorkContentErrors] = useState({});
  const [workContentLoading, setWorkContentLoading] = useState({
    memories: true,
    lessons: true,
  });
  const [highlightsLoading, setHighlightsLoading] = useState(true);
  const [highlightsError, setHighlightsError] = useState("");
  const [feedbackSubmissions, setFeedbackSubmissions] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [contactMessages, setContactMessages] = useState([]);
  const [contactMessagesLoading, setContactMessagesLoading] = useState(true);
  const [contactMessagesError, setContactMessagesError] = useState("");
  const [activeTab, setActiveTab] = useState("home");
  const [newItemSelection, setNewItemSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState("success");
  const [error, setError] = useState("");
  const [actionModal, setActionModal] = useState(null);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    return onAuthStateChanged(auth, (nextUser) => {
      setAuthReady(true);
      if (nextUser && adminUid && nextUser.uid !== adminUid) {
        signOut(auth).catch((authError) => {
          console.error("Could not sign out non-admin user:", authError);
          setError(authError.message);
        });
        setUser(null);
        setError("This account is not authorized to edit the portfolio.");
        return;
      }

      setUser(nextUser);
      if (nextUser) setError("");
    });
  }, []);

  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get(
      ADMIN_TAB_QUERY_KEY,
    );
    if (tabs.some(([id]) => id === requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, []);

  useEffect(() => {
    if (!user || !db) return;

    setAdminDataLoading({
      sections: true,
      projects: true,
      experience: true,
      achievements: true,
    });
    setWorkContentLoading({ memories: true, lessons: true });
    setWorkContentErrors({});
    setHighlightsLoading(true);
    setHighlightsError("");
    setFeedbackLoading(true);
    setContactMessagesLoading(true);
    setContactMessagesError("");
    const unsubscribeSections = onSnapshot(
      collection(db, "draftContent"),
      (snapshot) => {
        const nextSections = { ...defaultSections };
        snapshot.docs.forEach((item) => {
          if (Object.prototype.hasOwnProperty.call(nextSections, item.id)) {
            const data = item.data();
            nextSections[item.id] = {
              ...nextSections[item.id],
              ...data,
              photo:
                data.photo?.url && data.photo?.publicId ? data.photo : null,
              resume:
                data.resume?.url && data.resume?.publicId ? data.resume : null,
              photos: Array.isArray(data.photos)
                ? data.photos.filter(
                    (asset) =>
                      asset &&
                      typeof asset.url === "string" &&
                      typeof asset.publicId === "string",
                  )
                : [],
            };
          }
        });
        setSections(nextSections);
        setAdminDataLoading((current) => ({ ...current, sections: false }));
      },
      (snapshotError) => {
        console.error("Could not load content drafts:", snapshotError);
        setAdminDataLoading((current) => ({ ...current, sections: false }));
        setError(snapshotError.message);
      },
    );
    const unsubscribeProjects = onSnapshot(
      collection(db, "draftProjects"),
      (snapshot) => {
        setItems((current) => {
          const savedItems = snapshot.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                ...data,
                images: Array.isArray(data.images)
                  ? data.images.filter(
                      (asset) =>
                        asset &&
                        typeof asset.url === "string" &&
                        typeof asset.publicId === "string",
                    )
                  : [],
              };
            });
          const savedIds = new Set(savedItems.map((item) => item.id));
          const unsavedItems = current.projects.filter(
            (item) => item.status === "unsaved" && !savedIds.has(item.id),
          );
          return {
            ...current,
            projects: [...unsavedItems, ...savedItems].sort(
              (left, right) => (left.order || 0) - (right.order || 0),
            ),
          };
        });
        setAdminDataLoading((current) => ({ ...current, projects: false }));
      },
      (snapshotError) => {
        console.error("Could not load project drafts:", snapshotError);
        setAdminDataLoading((current) => ({ ...current, projects: false }));
        setError(snapshotError.message);
      },
    );
    const unsubscribeExperience = onSnapshot(
      collection(db, "draftExperience"),
      (snapshot) => {
        setItems((current) => ({
          ...current,
          experience: snapshot.docs
              .map((item) => {
                const data = item.data();
                const hasStructuredDates =
                  typeof data.startDate === "string" ||
                  typeof data.endDate === "string";
                const legacyDates = hasStructuredDates
                  ? null
                  : parseExperienceDateRange(data.date);

                return {
                  id: item.id,
                  ...data,
                  startDate: hasStructuredDates
                    ? data.startDate || ""
                    : legacyDates?.startDate || "",
                  endDate: hasStructuredDates
                    ? data.endDate || ""
                    : legacyDates?.endDate || "",
                  isCurrent:
                    typeof data.isCurrent === "boolean"
                      ? data.isCurrent
                      : !(hasStructuredDates
                          ? data.endDate
                          : legacyDates?.endDate),
                  datePrecision:
                    data.datePrecision || legacyDates?.datePrecision || "month",
                };
              })
            .sort((left, right) => (left.order || 0) - (right.order || 0)),
        }));
        setAdminDataLoading((current) => ({ ...current, experience: false }));
      },
      (snapshotError) => {
        console.error("Could not load experience drafts:", snapshotError);
        setAdminDataLoading((current) => ({ ...current, experience: false }));
        setError(snapshotError.message);
      },
    );
    const unsubscribeAchievements = onSnapshot(
      collection(db, "draftAchievements"),
      (snapshot) => {
        setItems((current) => {
          const savedItems = snapshot.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                ...data,
                images: Array.isArray(data.images)
                  ? data.images.filter(
                      (asset) =>
                        asset &&
                        typeof asset.url === "string" &&
                        typeof asset.publicId === "string",
                    )
                  : [],
              };
            });
          const savedIds = new Set(savedItems.map((item) => item.id));
          const { training, workAchievements } = splitTrainingAndWorkAchievements(savedItems);
          const unsavedItems = (section) => current[section].filter(
            (item) => item.status === "unsaved" && !savedIds.has(item.id),
          );
          return {
            ...current,
            achievements: [...unsavedItems("achievements"), ...training].sort(
              (left, right) => (left.order || 0) - (right.order || 0),
            ),
            workAchievements: [
              ...unsavedItems("workAchievements"),
              ...workAchievements.map((item) => ({ ...item, contentType: "workAchievement" })),
            ].sort(
              (left, right) => (left.order || 0) - (right.order || 0),
            ),
          };
        });
        setAdminDataLoading((current) => ({ ...current, achievements: false }));
      },
      (snapshotError) => {
        console.error("Could not load achievement drafts:", snapshotError);
        setAdminDataLoading((current) => ({ ...current, achievements: false }));
        setError(snapshotError.message);
      },
    );
    const unsubscribeWorkContent = [
      ["memories", "draftMemories"],
      ["lessons", "draftLessons"],
    ].map(([section, collectionName]) =>
      onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          setItems((current) => {
            const savedItems = snapshot.docs
              .map((item) => {
                const data = item.data();
                return {
                  id: item.id,
                  ...data,
                  images: Array.isArray(data.images)
                    ? data.images.filter(
                        (asset) =>
                          asset &&
                          typeof asset.url === "string" &&
                          typeof asset.publicId === "string",
                      )
                    : [],
                };
              });
            const savedIds = new Set(savedItems.map((item) => item.id));
            const unsavedItems = current[section].filter(
              (item) => item.status === "unsaved" && !savedIds.has(item.id),
            );
            return {
              ...current,
              [section]: [...unsavedItems, ...savedItems].sort(
                (left, right) => (left.order || 0) - (right.order || 0),
              ),
            };
          });
          setWorkContentErrors((current) => ({ ...current, [section]: "" }));
          setWorkContentLoading((current) => ({ ...current, [section]: false }));
        },
        (snapshotError) => {
          console.error(`Could not load ${section} drafts:`, snapshotError);
          setWorkContentErrors((current) => ({
            ...current,
            [section]:
              snapshotError.code === "permission-denied"
                ? "Access denied. Publish the updated Firestore rules before managing this section."
                : `Could not load this section: ${snapshotError.message}`,
          }));
          setWorkContentLoading((current) => ({ ...current, [section]: false }));
        },
      ),
    );
    const unsubscribeHighlights = onSnapshot(
      collection(db, "draftHighlights"),
      (snapshot) => {
        setItems((current) => {
          const savedItems = snapshot.docs.map((item) => {
            const data = item.data();
            const schedule = getHighlightSchedule(data);
            return {
              id: item.id,
              ...data,
              kind: data.kind || "event",
              significance: data.significance || "",
              startsAt: schedule?.startsAt || data.startsAt || "",
              endsAt: schedule?.endsAt || data.endsAt || "",
              image:
                data.image?.url && data.image?.publicId ? data.image : null,
            };
          });
          const savedIds = new Set(savedItems.map((item) => item.id));
          const unsavedItems = current.highlights.filter(
            (item) => item.status === "unsaved" && !savedIds.has(item.id),
          );
          return {
            ...current,
            highlights: [...unsavedItems, ...savedItems].sort(
              (left, right) => (left.order || 0) - (right.order || 0),
            ),
          };
        });
        setHighlightsError("");
        setHighlightsLoading(false);
      },
      (snapshotError) => {
        console.error("Could not load event highlights:", snapshotError);
        setHighlightsError(
          snapshotError.code === "permission-denied"
            ? "Access denied. Publish the updated Firestore rules before managing Events & Highlights."
            : `Could not load Events & Highlights: ${snapshotError.message}`,
        );
        setHighlightsLoading(false);
      },
    );
    const unsubscribeFeedback = onSnapshot(
      collection(db, "feedbackInbox"),
      (snapshot) => {
        setFeedbackSubmissions(
          snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort(
              (left, right) =>
                (right.submittedAt?.seconds || 0) -
                (left.submittedAt?.seconds || 0),
            ),
        );
        setFeedbackLoading(false);
      },
      (snapshotError) => {
        console.error("Could not load feedback submissions:", snapshotError);
        setFeedbackLoading(false);
        setError(snapshotError.message);
      },
    );
    const unsubscribeContactMessages = onSnapshot(
      collection(db, "contactInbox"),
      (snapshot) => {
        setContactMessages(
          snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort(
              (left, right) =>
                (right.submittedAt?.seconds || 0) -
                (left.submittedAt?.seconds || 0),
            ),
        );
        setContactMessagesError("");
        setContactMessagesLoading(false);
      },
      (snapshotError) => {
        console.error("Could not load contact requests:", snapshotError);
        setContactMessagesError(
          snapshotError.code === "permission-denied"
            ? "Access denied. Publish the updated Firestore rules to view contact requests."
            : "Contact requests could not be loaded.",
        );
        setContactMessagesLoading(false);
      },
    );

    return () => {
      unsubscribeSections();
      unsubscribeProjects();
      unsubscribeExperience();
      unsubscribeAchievements();
      unsubscribeWorkContent.forEach((unsubscribe) => unsubscribe());
      unsubscribeHighlights();
      unsubscribeFeedback();
      unsubscribeContactMessages();
    };
  }, [user]);

  const showActionError = (actionMessage) => {
    setError("");
    setMessage("");
    setActionModal({ status: "error", message: actionMessage });
  };

  const requestConfirmation = ({
    title,
    message,
    confirmLabel = "Continue",
    destructive = false,
    onConfirm,
    onCancel,
  }) => {
    setError("");
    setMessage("");
    setActionModal({
      status: "confirm",
      title,
      message,
      confirmLabel,
      destructive,
      onConfirm,
      onCancel,
    });
  };

  const closeActionModal = () => {
    if (actionModal?.status === "confirm") actionModal.onCancel?.();
    setActionModal(null);
    setMessage("");
    setError("");
  };

  const runAction = async (action, successMessage, tone = "success") => {
    setBusy(true);
    setError("");
    setMessage("");
    setActionModal({
      status: "loading",
      message: "Please wait while this action finishes.",
    });
    try {
      await action();
      setMessage(successMessage);
      setMessageTone(tone);
      setActionModal({ status: "success", message: successMessage });
    } catch (actionError) {
      setActionModal({
        status: "error",
        message:
          actionError instanceof Error
            ? actionError.message
            : "An unexpected problem stopped this action.",
      });
    } finally {
      setBusy(false);
    }
  };

  const uploadSiteIcon = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!BRAND_ICON_TYPES.has(file.type)) {
      showActionError(
        "Choose a PNG, JPG, WEBP, or GIF image for the site logo.",
      );
      return;
    }
    if (!db) {
      showActionError("Firebase is not configured, so the logo cannot be saved.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");
    setActionModal({
      status: "loading",
      message: "Uploading the site logo. Please wait.",
    });

    let uploadedIcon = null;
    try {
      const [asset] = await uploadCloudinaryFiles([file]);
      if (!asset) throw new Error("Cloudinary did not return the uploaded image.");
      uploadedIcon = asset;
      await setDoc(
        doc(db, "publicContent", "branding"),
        { icon: asset, updatedAt: serverTimestamp() },
        { merge: true },
      );
      const successMessage = "The site logo was updated.";
      setMessage(successMessage);
      setMessageTone("success");
      setActionModal({ status: "success", message: successMessage });
    } catch (uploadError) {
      console.error("Could not update site branding:", uploadError);
      const errorMessage =
        uploadError instanceof Error
          ? uploadError.message
          : "An unexpected problem stopped the logo upload.";
      setActionModal({
        status: "error",
        message: uploadedIcon
          ? `The image uploaded, but could not be saved as the site logo. ${errorMessage}`
          : errorMessage,
      });
    } finally {
      setUploading(false);
    }
  };

  const updateSection = (section, key, value) => {
    setSections((current) => ({
      ...current,
      [section]: { ...current[section], [key]: value },
    }));
  };

  const updateAboutDetail = (index, key, value) => {
    const details = Array.isArray(sections.about.details)
      ? sections.about.details
      : [];
    updateSection(
      "about",
      "details",
      details.map((detail, detailIndex) =>
        detailIndex === index ? { ...detail, [key]: value } : detail,
      ),
    );
  };

  const addAboutDetail = () => {
    const details = Array.isArray(sections.about.details)
      ? sections.about.details
      : [];
    updateSection("about", "details", [...details, { label: "", value: "" }]);
  };

  const removeAboutDetail = (index) => {
    const details = Array.isArray(sections.about.details)
      ? sections.about.details
      : [];
    updateSection(
      "about",
      "details",
      details.filter((_, detailIndex) => detailIndex !== index),
    );
  };

  const updateItem = (section, id, key, value) => {
    setItems((current) => ({
      ...current,
      [section]: current[section].map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const uploadFiles = async (
    event,
    section,
    itemId,
    field,
    targetImageIndex = null,
  ) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;

    const isPdf = field === "resume";
    const isCertificateDocument = section === "workAchievements" && field === "document";
    const isHighlightImage = section === "highlights" && field === "image";
    const allowedTypes = isPdf
      ? ["application/pdf"]
      : isHighlightImage
        ? ["image/jpeg", "image/png", "image/webp", "image/gif"]
        : ["image/jpeg", "image/png", "image/webp"];
    if (files.some((file) => isCertificateDocument ? !isCertificateFile(file) : !allowedTypes.includes(file.type))) {
      showActionError(
        isCertificateDocument
          ? "Choose a PDF, DOC, or DOCX certificate file."
          : isPdf
          ? "Choose a PDF file for the CV."
          : isHighlightImage
            ? "Choose JPG, PNG, WEBP, or GIF images only."
            : "Choose JPG, PNG, or WEBP image files only.",
      );
      return;
    }
    const isAboutPhotos = section === "about" && field === "photos";
    const maximumFileSize = isAboutPhotos
      ? MAX_ABOUT_PHOTO_FILE_SIZE_BYTES
      : 5 * 1024 * 1024;
    if (files.some((file) => file.size > maximumFileSize)) {
      showActionError(
        isAboutPhotos
          ? `Each About photo must be ${MAX_ABOUT_PHOTO_FILE_SIZE_MB} MB or smaller.`
          : "Each file must be 5 MB or smaller.",
      );
      return;
    }

    const isHomeMedia = section === "home";
    const isExperienceLogo =
      section === "experience" && field === "organizationLogo";
    const item = isHomeMedia || isAboutPhotos
      ? null
      : items[section]?.find((candidate) => candidate.id === itemId);
    const currentImages = isAboutPhotos
      ? sections.about.photos || []
      : isHighlightImage
        ? (item?.image ? [item.image] : [])
      : item?.images || [];
    const maximumImages =
      section === "memories"
        ? MAX_MEMORY_IMAGES
        : section === "about"
          ? MAX_ABOUT_PHOTOS
          : 4;
    if (
      (isHomeMedia ||
        isHighlightImage ||
        isExperienceLogo ||
        isCertificateDocument ||
        Number.isInteger(targetImageIndex)) &&
      files.length !== 1
    ) {
      showActionError("Select exactly one file to replace.");
      return;
    }
    if (
      !isHomeMedia &&
      !isHighlightImage &&
      !isExperienceLogo &&
      !isCertificateDocument &&
      !Number.isInteger(targetImageIndex) &&
      currentImages.length + files.length > maximumImages
    ) {
      showActionError(
        section === "memories"
          ? "Memory albums can have up to 20 images."
          : section === "about"
            ? `About can have up to ${MAX_ABOUT_PHOTOS} photos.`
            : "Projects and certificates can have up to 4 images.",
      );
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");
    setActionModal({
      status: "loading",
      message: `Uploading ${files.length} file${files.length === 1 ? "" : "s"} to Cloudinary. Please wait.`,
    });
    try {
      const uploadedAssets = await uploadCloudinaryFiles(files, {
        maximumFileSize,
      });
      if (isHomeMedia) {
        updateSection("home", field, uploadedAssets[0]);
      } else if (isAboutPhotos) {
        const nextPhotos = [...currentImages];
        if (Number.isInteger(targetImageIndex)) {
          nextPhotos[targetImageIndex] = uploadedAssets[0];
        } else {
          nextPhotos.push(...uploadedAssets);
        }
        updateSection("about", "photos", nextPhotos);
      } else if (isHighlightImage) {
        updateItem(section, itemId, "image", uploadedAssets[0]);
      } else if (isExperienceLogo || isCertificateDocument) {
        updateItem(section, itemId, field, uploadedAssets[0]);
      } else {
        if (Number.isInteger(targetImageIndex)) {
          const nextImages = [...currentImages];
          nextImages[targetImageIndex] = uploadedAssets[0];
          updateItem(section, itemId, "images", nextImages);
        } else {
          updateItem(section, itemId, "images", [
            ...currentImages,
            ...uploadedAssets,
          ]);
        }
      }
      const successMessage = `${uploadedAssets.length} file${uploadedAssets.length === 1 ? "" : "s"} uploaded.`;
      setMessage(successMessage);
      setMessageTone("success");
      setActionModal({ status: "success", message: successMessage });
    } catch (uploadError) {
      if (uploadError.uploadedAssets?.length) {
        if (isAboutPhotos) {
          updateSection("about", "photos", [
            ...currentImages,
            ...uploadError.uploadedAssets,
          ]);
        } else if (isHighlightImage) {
          updateItem(section, itemId, "image", uploadError.uploadedAssets[0]);
        } else if (field === "images") {
          updateItem(section, itemId, "images", [
            ...currentImages,
            ...uploadError.uploadedAssets,
          ]);
        }
      }
      showActionError(
        uploadError instanceof Error
          ? uploadError.message
          : "The file upload failed unexpectedly.",
      );
    } finally {
      setUploading(false);
    }
  };

  const removeAsset = (section, item, asset, field) => {
    requestConfirmation({
      title: "Remove this file?",
      message:
        "This removes the file from the portfolio draft. The Cloudinary file will remain in your account.",
      confirmLabel: "Remove file",
      destructive: true,
      onConfirm: () => {
        if (section === "home") {
          updateSection("home", field, null);
        } else if (section === "highlights") {
          updateItem(section, item.id, field, null);
        } else if (section === "about" && field === "photos") {
          updateSection(
            "about",
            "photos",
            (sections.about.photos || []).filter(
              (currentAsset) => currentAsset.publicId !== asset.publicId,
            ),
          );
        } else if (field === "organizationLogo" || field === "document") {
          updateItem(section, item.id, field, null);
        } else {
          updateItem(
            section,
            item.id,
            "images",
            item.images.filter(
              (currentAsset) => currentAsset.publicId !== asset.publicId,
            ),
          );
        }

        const successMessage =
          "File removed from the draft. Save or publish to update the portfolio; the Cloudinary file remains in your account.";
        setMessage(successMessage);
        setMessageTone("draft");
        setActionModal({ status: "success", message: successMessage });
      },
    });
  };

  const shiftImage = (section, item, index, direction) => {
    const images = [...(item.images || [])];
    const destination = index + direction;
    if (destination < 0 || destination >= images.length) return;
    [images[index], images[destination]] = [
      images[destination],
      images[index],
    ];
    updateItem(section, item.id, "images", images);
  };

  const shiftAboutPhoto = (index, direction) => {
    const photos = [...(sections.about.photos || [])];
    const destination = index + direction;
    if (destination < 0 || destination >= photos.length) return;
    [photos[index], photos[destination]] = [
      photos[destination],
      photos[index],
    ];
    updateSection("about", "photos", photos);
  };

  const saveSection = (section) => {
    const content = { id: section, ...sections[section] };
    if (section === "home" && !content.name.trim()) {
      showActionError("Please enter a name before saving.");
      return;
    }
    const sectionName = tabs.find(([id]) => id === section)?.[1];
    void runAction(
      () => saveDraft(section, content),
      `${sectionName} draft saved.${content.published ? " The published version remains live." : ""}`,
      "draft",
    );
  };

  const publishSection = (section) => {
    const content = { id: section, ...sections[section] };
    if (section === "home" && !content.name.trim()) {
      showActionError("Please enter a name before publishing.");
      return;
    }
    void runAction(
      () => publishDraft(section, content),
      `${tabs.find(([id]) => id === section)?.[1]} section published.`,
      "success",
    );
  };

  const unpublishSection = (section) => {
    const content = { id: section, ...sections[section] };
    void runAction(
      () => unpublishDraft(section, content),
      `${tabs.find(([id]) => id === section)?.[1]} section unpublished.`,
      "unpublished",
    );
  };

  const removeSection = (section) => {
    requestConfirmation({
      title: `Delete the ${section} section?`,
      message:
        "This removes the section and its media references. Cloudinary files will remain in your account.",
      confirmLabel: "Delete section",
      destructive: true,
      onConfirm: () => {
        const content = { id: section, ...sections[section] };
        void runAction(async () => {
          await deleteContent(section, content);
          setSections((current) => ({
            ...current,
            [section]: { ...defaultSections[section] },
          }));
        }, `${section} section deleted.`);
      },
    });
  };

  const addItem = (section) => {
    const nextOrder =
      items[section].reduce(
        (lowestOrder, item) => Math.min(lowestOrder, Number(item.order) || 0),
        0,
      ) - 1;
    const nextItem = newItem(section, nextOrder);
    setItems((current) => ({
      ...current,
      [section]: [nextItem, ...current[section]],
    }));
    setNewItemSelection({ section, id: nextItem.id });
    return nextItem.id;
  };

  const importContentDrafts = (section, entries) => {
    if (busy || uploading) throw new Error("Wait for the current action to finish before importing.");
    const names = {
      experience: "experiences",
      projects: "projects",
      achievements: "training and certificates",
      lessons: "work lessons",
      highlights: "holidays and events",
    };
    const name = names[section];
    if (!name) throw new Error("This section does not support bulk imports.");
    return new Promise((resolve, reject) => {
      requestConfirmation({
        title: "Save these as drafts?",
        message: `Save ${entries.length} ${name} as drafts? They will not be published. Save any edits to existing entries first, as the list may refresh.`,
        confirmLabel: "Save drafts",
        onCancel: () => resolve(false),
        onConfirm: () => {
          setBusy(true);
          setError("");
          setMessage("");
          setActionModal({
            status: "loading",
            message: "Saving the imported drafts. Please wait.",
          });
          void (async () => {
            try {
              const collectionName = {
                experience: "draftExperience",
                projects: "draftProjects",
                achievements: "draftAchievements",
                lessons: "draftLessons",
                highlights: "draftHighlights",
              }[section];
              const snapshot = await getDocs(collection(db, collectionName));
              const existing = [
                ...items[section],
                ...snapshot.docs.map((entry) => entry.data()),
              ];
              const firstOrder = existing.reduce(
                (lowest, item) => Math.min(lowest, Number(item.order) || 0),
                0,
              ) - entries.length;
              const drafts = entries.map((entry, index) => {
                const draft = {
                  ...newItem(section, firstOrder + index),
                  ...entry,
                  title: entry.title.trim(),
                };
                if (["experience", "achievements", "lessons"].includes(section)) {
                  draft.organization = (entry.organization || "").trim();
                }
                if (section === "highlights") {
                  draft.kind = entry.kind || "event";
                  draft.startsAt = entry.startsAt;
                  draft.endsAt = entry.endsAt;
                  draft.link = (entry.link || "").trim();
                  draft.significance = (entry.significance || "").trim();
                }
                if (section === "projects") {
                  draft.liveUrl = (entry.liveUrl || "").trim();
                  draft.sourceUrl = (entry.sourceUrl || "").trim();
                  draft.technologies = (entry.technologies || "")
                    .split(",").map((value) => value.trim()).filter(Boolean);
                }
                if (section === "experience") {
                  const startDate = entry.startDate.trim();
                  const endDate = entry.endDate.trim();
                  draft.startDate = /^\d{4}$/.test(startDate)
                    ? `${startDate}-01`
                    : startDate;
                  draft.endDate = /^\d{4}$/.test(endDate)
                    ? `${endDate}-12`
                    : endDate;
                  draft.isCurrent = entry.isCurrent;
                  draft.datePrecision = entry.datePrecision;
                  draft.date = formatExperienceDateRange(draft);
                }
                return draft;
              });
              await saveImportedDrafts(section, drafts);
              const successMessage = `${drafts.length} ${name} imported as drafts. Review them before publishing.`;
              setMessage(successMessage);
              setMessageTone("draft");
              setActionModal({ status: "success", message: successMessage });
              resolve(true);
            } catch (importError) {
              const errorMessage =
                importError instanceof Error
                  ? importError.message
                  : "An unexpected problem stopped the import.";
              setActionModal({ status: "error", message: errorMessage });
              reject(importError);
            } finally {
              setBusy(false);
            }
          })();
        },
      });
    });
  };

  const validateItem = (section, item, { publishing = false } = {}) => {
    if (!item.title.trim()) {
      showActionError("Please enter a title before saving or publishing.");
      return false;
    }
    if (section === "memories" && !item.organization.trim()) {
      showActionError("Please enter a company for this memory album.");
      return false;
    }
    if (section === "workAchievements" && publishing && !item.document) {
      showActionError("Upload a PDF or Word document before publishing this work achievement.");
      return false;
    }
    if (section === "highlights" && publishing && !item.image) {
      showActionError("Upload a poster or event image before publishing.");
      return false;
    }
    if (section === "highlights" && !getHighlightSchedule(item)) {
      showActionError(
        "Set a valid start and end time. The end must not be before the start.",
      );
      return false;
    }
    if (section === "experience") {
      const isCurrent = item.isCurrent ?? !item.endDate;
      if (item.endDate && !item.startDate) {
        showActionError("Choose a start date before entering an end date.");
        return false;
      }
      if (!isCurrent && !item.endDate) {
        showActionError("Choose an end date or mark this as your current role.");
        return false;
      }
      if (item.startDate && item.endDate && item.endDate < item.startDate) {
        showActionError("The end date must be the same as or later than the start date.");
        return false;
      }
      if (!item.startDate && !item.date) {
        showActionError("Choose a start date before saving this experience.");
        return false;
      }
    }
    return true;
  };

  const getItemForSave = (section, item) =>
    section === "experience" && item.startDate
      ? { ...item, date: formatExperienceDateRange(item) }
      : item;

  const saveItem = (section, item) => {
    if (!validateItem(section, item)) return;
    const content = getItemForSave(section, item);
    const itemLabel = getItemLabel(section, item);
    void runAction(
      () => saveDraft(section, content),
      `${itemLabel} draft saved.${content.published ? " The published version remains live." : ""}`,
      "draft",
    );
  };

  const toggleHomepageSelection = (section, itemId, selected) => {
    const maximumSelection = section === "achievements" ? 6 : 3;
    const sectionItems = items[section].filter(
      (item) => item.status !== "unsaved",
    );
    const selectedIds = getHomepageSelection(
      sectionItems.filter((item) => item.published),
      maximumSelection,
    ).map((item) => item.id);

    if (selected) {
      if (!selectedIds.includes(itemId)) selectedIds.push(itemId);
    } else {
      const selectedIndex = selectedIds.indexOf(itemId);
      if (selectedIndex !== -1) selectedIds.splice(selectedIndex, 1);
    }
    if (selectedIds.length > maximumSelection) {
      showActionError(
        `You can show up to ${maximumSelection} items on the homepage.`,
      );
      return;
    }

    void runAction(
      () =>
        saveHomepageSelection(section, sectionItems, [...selectedIds]),
      selected
        ? "Item added to the homepage."
        : "Item removed from the homepage.",
    );
  };

  const reorderHomepageSelection = (section, itemId, position) => {
    const maximumSelection = section === "achievements" ? 6 : 3;
    const sectionItems = items[section].filter(
      (item) => item.status !== "unsaved",
    );
    const selectedIds = getHomepageSelection(
      sectionItems.filter((item) => item.published),
      maximumSelection,
    ).map((item) => item.id);
    const currentIndex = selectedIds.indexOf(itemId);
    if (
      currentIndex === -1 ||
      !Number.isInteger(position) ||
      position < 1 ||
      position > selectedIds.length
    ) {
      showActionError("Choose a valid position for a selected item.");
      return;
    }

    selectedIds.splice(currentIndex, 1);
    selectedIds.splice(position - 1, 0, itemId);
    void runAction(
      () => saveHomepageSelection(section, sectionItems, selectedIds),
      "Homepage display order updated.",
    );
  };

  const publishItem = (section, item) => {
    if (!validateItem(section, item, { publishing: true })) return;
    const content = getItemForSave(section, item);
    const itemLabel = getItemLabel(section, item);
    void runAction(
      () => publishDraft(section, content),
      `${itemLabel} published.`,
      "success",
    );
  };

  const publishAllHighlights = (items) => {
    const pendingItems = getPendingHighlightItems(items);
    if (!pendingItems.length) return;
    const readyItems = [];
    const skippedItems = [];
    for (const item of pendingItems) {
      const issue = getHighlightPublishIssue(item);
      if (issue) skippedItems.push({ item, issue });
      else readyItems.push(item);
    }

    const skippedDetails = skippedItems
      .slice(0, 3)
      .map(({ item, issue }) => `${item.title || "Untitled"}: ${issue}`)
      .join("; ");
    const remainingSkipped =
      skippedItems.length > 3
        ? `; and ${skippedItems.length - 3} more need attention`
        : "";

    if (!readyItems.length) {
      showActionError(
        `No pending items are ready to publish. ${skippedDetails}${remainingSkipped}`,
      );
      return;
    }

    const skippedNotice = skippedItems.length
      ? `\n\n${skippedItems.length} item(s) will stay pending: ${skippedDetails}${remainingSkipped}.`
      : "";
    requestConfirmation({
      title: "Publish ready events?",
      message: `Publish ${readyItems.length} ready holiday(s) and event(s)? They will appear on the homepage only during their scheduled time.${skippedNotice}`,
      confirmLabel: "Publish",
      onConfirm: () =>
        void runAction(
          () => publishHighlightDrafts(readyItems),
          `${readyItems.length} holidays and events published.${
            skippedItems.length
              ? ` ${skippedItems.length} item(s) skipped: ${skippedDetails}${remainingSkipped}.`
              : ""
          }`,
          skippedItems.length ? "draft" : "success",
        ),
    });
  };

  const unpublishItem = (section, item) =>
    void runAction(
      () => unpublishDraft(section, item),
      `${getItemLabel(section, item)} unpublished.`,
      "unpublished",
    );

  const removeItem = (section, item) => {
    const itemTitle = typeof item.title === "string" ? item.title.trim() : "";
    requestConfirmation({
      title: itemTitle
        ? `Delete "${itemTitle}"?`
        : `Delete this ${getItemLabel(section, item).toLowerCase()}?`,
      message:
        section === "lessons"
          ? "This will permanently remove this item from the portfolio."
          : "This will remove the item from the portfolio. Its Cloudinary assets will remain in your account.",
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: () => {
        if (item.status === "unsaved") {
          setItems((current) => ({
            ...current,
            [section]: current[section].filter((entry) => entry.id !== item.id),
          }));
          const itemLabel = getItemLabel(section, item);
          setMessage(`${itemLabel} deleted.`);
          setMessageTone("success");
          setActionModal({
            status: "success",
            message: `${itemLabel} deleted.`,
          });
          return;
        }

        void runAction(
          () => deleteContent(section, item),
          `${getItemLabel(section, item)} deleted.`,
        );
      },
    });
  };

  const publishFeedback = (item) =>
    void runAction(async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, "publicFeedback", item.id), {
        name: item.name || "Anonymous",
        role: item.role || "",
        message: item.message,
        publishedAt: serverTimestamp(),
      });
      batch.update(doc(db, "feedbackInbox", item.id), {
        status: "published",
        publishedAt: serverTimestamp(),
      });
      await batch.commit();
    }, "Feedback published on the homepage.");

  const unpublishFeedback = (item) =>
    void runAction(async () => {
      const batch = writeBatch(db);
      batch.delete(doc(db, "publicFeedback", item.id));
      batch.update(doc(db, "feedbackInbox", item.id), {
        status: "unpublished",
        unpublishedAt: serverTimestamp(),
      });
      await batch.commit();
    }, "Feedback removed from the homepage.");

  const deleteFeedback = (item) => {
    requestConfirmation({
      title: "Delete this feedback?",
      message: `Feedback from "${item.name || "Anonymous"}" will be permanently deleted.`,
      confirmLabel: "Delete feedback",
      destructive: true,
      onConfirm: () =>
        void runAction(async () => {
          const publicFeedbackRef = doc(db, "publicFeedback", item.id);
          const publicFeedbackSnapshot = await getDoc(publicFeedbackRef);
          if (publicFeedbackSnapshot.exists()) {
            await updateDoc(publicFeedbackRef, { likesDisabled: true });
          }
          await deleteFeedbackLikes(db, item.id);

          const batch = writeBatch(db);
          batch.delete(publicFeedbackRef);
          batch.delete(doc(db, "feedbackInbox", item.id));
          await batch.commit();
        }, "Feedback deleted."),
    });
  };

  const markContactHandled = (item) =>
    void runAction(
      () =>
        updateDoc(doc(db, "contactInbox", item.id), {
          status: "handled",
          handledAt: serverTimestamp(),
        }),
      "Contact request marked as handled.",
    );

  const deleteContactMessage = (item) => {
    requestConfirmation({
      title: "Delete this contact request?",
      message: `The message from ${item.name} will be permanently deleted.`,
      confirmLabel: "Delete message",
      destructive: true,
      onConfirm: () =>
        void runAction(
          () => deleteDoc(doc(db, "contactInbox", item.id)),
          "Contact request deleted.",
        ),
    });
  };

  const importCv = () => {
    requestConfirmation({
      title: "Import CV content?",
      message:
        "This will import and publish the CV content if the CMS is empty. The CV PDF and photos will not be included.",
      confirmLabel: "Import and publish",
      onConfirm: () =>
        void runAction(
          publishCvStarterContent,
          "CV content imported and published. You can edit it anytime from this dashboard.",
        ),
    });
  };

  const handleSignIn = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (credential.user.uid !== adminUid) {
        await signOut(auth);
        throw new Error("This account is not authorized to edit the portfolio.");
      }
    } catch (signInError) {
      console.error("Could not sign in to portfolio admin:", signInError);
      setError(signInError.message);
    } finally {
      setBusy(false);
      setPassword("");
    }
  };

  const handleSignOut = () =>
    void runAction(() => signOut(auth), "Signed out.");

  if (!isFirebaseConfigured) {
    return (
      <>
        <VantaBirdsBackground fullViewport />
        <section className="relative z-10 mx-auto max-w-2xl px-5 py-12">
          <h1 className="mb-4 text-3xl font-bold">Portfolio Studio</h1>
          <p>Firebase is not configured. Copy the values from firebase.env.example to .env.local.</p>
        </section>
      </>
    );
  }

  if (!adminUid) {
    return (
      <>
        <VantaBirdsBackground fullViewport />
        <section className="relative z-10 mx-auto max-w-2xl px-5 py-12">
          <h1 className="mb-4 text-3xl font-bold">Portfolio Studio</h1>
          <p>
            Set NEXT_PUBLIC_FIREBASE_ADMIN_UID to the admin user&apos;s UID from
            Firebase Authentication before signing in.
          </p>
        </section>
      </>
    );
  }

  if (!authReady) {
    return (
      <>
        <VantaBirdsBackground fullViewport />
        <div className="relative z-10">
          <AdminSessionSkeleton />
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <VantaBirdsBackground fullViewport />
        <section className="relative z-10 mx-auto max-w-md px-5 py-12">
          <h1 className="mb-2 text-3xl font-bold">Portfolio Studio</h1>
          <p className="mb-6 text-gray-600 dark:text-gray-300">
            Sign in with the admin account created in Firebase Authentication.
          </p>
          {error && (
            <AdminNotice tone="error" onDismiss={() => setError("")}>
              {error}
            </AdminNotice>
          )}
          <form onSubmit={handleSignIn} className="space-y-4">
            <label className="block">
              <span className="mb-1 block">Admin email</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded border border-gray-300 bg-transparent p-3"
              />
            </label>
            <label className="block">
              <span className="mb-1 block">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded border border-gray-300 bg-transparent p-3"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#168e78] px-4 py-3 font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-60 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>
      </>
    );
  }

  const section = activeTab;
  const sectionData = sections[section];
  const sectionLoading = sectionData
    ? adminDataLoading.sections
    : section === "memories" || section === "lessons"
      ? workContentLoading[section]
      : section === "workAchievements"
        ? adminDataLoading.achievements
        : adminDataLoading[section] || false;
  const notifications = getAdminNotifications({
    sections,
    items,
    feedback: feedbackSubmissions,
    contactRequests: contactMessages,
  });
  const notificationCounts = notifications.reduce((counts, notification) => {
    counts[notification.section] = (counts[notification.section] || 0) + 1;
    return counts;
  }, {});
  const notificationSectionOptions = sectionOptions.map(({ value, label }) => {
    const count = notificationCounts[value] || 0;
    return { value, label: count ? `${label} (${count})` : label };
  });
  const siteInitials = (siteHome.name || "Portfolio")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const selectAdminSection = (nextSection) => {
    setActiveTab(nextSection);
    const url = new URL(window.location.href);
    url.searchParams.set(ADMIN_TAB_QUERY_KEY, nextSection);
    window.history.replaceState(window.history.state, "", url);
    setError("");
    setMessage("");
  };
  const openNotification = (notification) => {
    setNewItemSelection(
      notification.targetSection && notification.targetId
        ? { section: notification.targetSection, id: notification.targetId }
        : null,
    );
    selectAdminSection(notification.section);
  };

  return (
    <>
      <VantaBirdsBackground fullViewport />
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {actionModal && (
        <ActionFeedbackModal
          action={actionModal}
          onClose={closeActionModal}
        />
      )}
      <div className="animate-admin-enter relative z-20 mb-8 overflow-visible rounded-[2rem] border border-[#d8e6e1] bg-gradient-to-br from-white via-white to-[#eaf7f1] p-3 shadow-[0_24px_70px_-46px_rgba(18,33,38,0.45)] dark:border-white/10 dark:from-[#102127] dark:via-[#102127] dark:to-[#12352f] sm:p-4 lg:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]"
        >
          <div className="absolute inset-x-8 top-0 h-[2px] overflow-hidden bg-gradient-to-r from-transparent via-[#21b995]/25 to-transparent">
            <div className="admin-header-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-[#21b995] to-transparent" />
          </div>
          <div className="absolute -right-10 -top-20 h-48 w-48 rounded-full border border-[#168e78]/10 dark:border-[#5be0bf]/10" />
        </div>
        <div className="relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5">
          <div className="min-w-0 space-y-4">
            <div className="relative z-10 flex min-w-0 flex-col gap-4 rounded-3xl border border-[#dce7e4]/80 bg-white/75 p-4 text-left shadow-sm dark:border-white/10 dark:bg-[#102127]/65 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
              <input
                ref={brandIconInputRef}
                id="site-brand-icon-input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Upload a new site logo"
                className="sr-only"
                disabled={busy || uploading}
                onChange={uploadSiteIcon}
              />
              <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
                <div className="group relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
                  <PortfolioImage
                    url={branding.icon?.url || "/icon.png"}
                    alt="Portfolio website logo"
                    objectFit="contain"
                    transparent
                    fallbackText={siteInitials}
                    fallbackClassName="text-lg font-bold tracking-wide text-[#5be0bf]"
                    className="animate-admin-brand-mark-enter h-14 w-14 rounded-2xl border border-[#5be0bf]/30 bg-[#07191c] p-1 shadow-[0_12px_28px_rgba(7,25,28,0.22)] ring-4 ring-white/70 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none sm:h-16 sm:w-16 dark:ring-white/5"
                  />
                  <button
                    type="button"
                    onClick={() => brandIconInputRef.current?.click()}
                    disabled={busy || uploading}
                    aria-label="Edit site logo"
                    aria-controls="site-brand-icon-input"
                    title="Edit site logo"
                    className="absolute -bottom-1 -right-1 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#168e78] text-white shadow-md transition duration-200 hover:scale-110 hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21b995] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#102127] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce] motion-reduce:transition-none"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        d="m12.8 4.2 3 3M4 16l3.2-.7L16 6.5a1.4 1.4 0 0 0-2-2l-8.8 8.8L4 16Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div
                  className="animate-admin-brand-copy min-w-0 text-center sm:text-left"
                  style={{ animationDelay: "90ms" }}
                >
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#168e78] dark:text-[#5be0bf]">
                    Portfolio workspace
                  </p>
                  <h1 className="whitespace-nowrap text-2xl font-bold tracking-tight text-[#122126] dark:text-white sm:text-3xl">
                    Portfolio Studio
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <div className="inline-flex max-w-full flex-col items-center gap-1 rounded-full border border-[#dce7e4] bg-white/80 px-3 py-2 shadow-sm dark:border-white/10 dark:bg-white/5 sm:flex-row sm:gap-2 sm:py-1.5">
                      <span className="flex items-center gap-2 text-[11px] text-[#667779] dark:text-white/50">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1aab82] shadow-[0_0_0_3px_rgba(26,171,130,0.12)]" />
                        Signed in as
                      </span>
                      <span className="min-w-0 max-w-full break-words text-xs font-medium text-[#365054] dark:text-white/75">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <AdminDayClock />
            </div>
            <AdminWelcomeGreeting />
          </div>
          <div className="animate-admin-header-actions relative z-20 flex flex-col gap-5 rounded-3xl border border-[#dce7e4]/80 bg-gradient-to-br from-white/90 to-[#f0f8f5]/90 p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#21b995]/40 hover:shadow-lg dark:border-white/10 dark:from-[#142b2e] dark:to-[#102127] sm:p-5 motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#168e78] dark:text-[#5be0bf]">
                  Workspace
                </p>
                <h2 className="mt-1 text-lg font-bold tracking-tight text-[#122126] dark:text-white">
                  Quick actions
                </h2>
                <p className="mt-1 text-xs text-[#667779] dark:text-white/50">
                  Keep your portfolio up to date.
                </p>
              </div>
              <AdminNotificationBell
                notifications={notifications}
                onOpen={openNotification}
              />
            </div>
            <div className="mt-auto grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <button
                type="button"
                onClick={importCv}
                disabled={busy || uploading}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#168e78] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-12px_rgba(22,142,120,0.8)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0f766e] hover:shadow-lg active:translate-y-0 disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce] motion-reduce:transform-none motion-reduce:transition-none"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4"
                >
                  <path
                    d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12.5v3A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Import and publish CV
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={busy}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#cbd9d5] bg-white/70 px-4 py-2 text-sm font-medium shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#21b995] hover:bg-white hover:shadow-md active:translate-y-0 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:hover:border-[#4ed8b6] dark:hover:bg-white/10 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4"
                >
                  <path
                    d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8m4-3 3-3-3-3m3 3H8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      {message && (
        <AdminNotice
          tone={messageTone}
          onDismiss={() => setMessage("")}
        >
          {message}
        </AdminNotice>
      )}
      {error && (
        <AdminNotice tone="error" onDismiss={() => setError("")}>
          {error}
        </AdminNotice>
      )}
      {uploading && (
        <AdminNotice tone="info">
          Uploading media to Cloudinary...
        </AdminNotice>
      )}
      {busy && (
        <AdminNotice tone="info">
          Saving changes...
        </AdminNotice>
      )}

      <div
        className="animate-admin-enter relative z-40 mb-8 lg:hidden"
        style={{ animationDelay: "70ms" }}
      >
        <span
          id="admin-section-select-label"
          className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-[#667779] dark:text-white/55"
        >
          Choose a section
        </span>
        <AccessibleDropdown
          ariaLabelledBy="admin-section-select-label"
          onChange={selectAdminSection}
          options={notificationSectionOptions}
          triggerClassName="min-h-12 px-4 text-[#183037] shadow-sm dark:text-white"
          value={activeTab}
        />
      </div>

      <div
        role="group"
        aria-label="Portfolio sections"
        className="animate-admin-enter mb-8 hidden overflow-x-auto rounded-2xl border border-[#dce7e4] bg-[#f3f8f6] p-1.5 shadow-sm dark:border-white/10 dark:bg-[#102127] lg:block"
        style={{ animationDelay: "70ms" }}
      >
        <div className="flex w-max min-w-full gap-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              id={`admin-section-${id}`}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => selectAdminSection(id)}
              className={`relative flex flex-1 items-center justify-center whitespace-nowrap rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium transition duration-300 ease-out active:scale-[0.98] motion-reduce:transition-none ${
                activeTab === id
                  ? "bg-[#168e78] text-white shadow-sm dark:bg-[#4ed8b6] dark:text-[#09201e]"
                  : "text-[#5b6d70] hover:bg-white hover:text-[#168e78] dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-[#5be0bf]"
              }`}
            >
              <span>{label}</span>
              {notificationCounts[id] > 0 && (
                <span
                  aria-label={`${notificationCounts[id]} items need attention`}
                  className={`ml-2 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    activeTab === id
                      ? "bg-white/20 text-white dark:bg-[#09201e]/15 dark:text-[#09201e]"
                      : "bg-[#e8bd63]/25 text-[#805a0c] dark:bg-[#80652e]/35 dark:text-[#f6dc9a]"
                  }`}
                >
                  {notificationCounts[id]}
                </span>
              )}
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 bottom-1 h-0.5 origin-left rounded-full bg-current transition-transform duration-300 ease-out motion-reduce:transition-none ${
                  activeTab === id ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div
        key={section}
        role="region"
        aria-label={`${tabs.find(([id]) => id === section)?.[1]} section`}
        className={`animate-admin-enter min-w-0 ${
          section === "about" ? "overflow-x-clip" : ""
        }`}
        style={{ animationDelay: "130ms" }}
      >
      {section === "feedback" ? (
        <FeedbackManager
          items={feedbackSubmissions}
          loading={feedbackLoading}
          busy={busy}
          onPublish={publishFeedback}
          onUnpublish={unpublishFeedback}
          onDelete={deleteFeedback}
        />
      ) : sectionData && sectionLoading ? (
        <AdminEditorSkeleton section={section} />
      ) : sectionData ? (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-semibold">
              {tabs.find(([id]) => id === section)?.[1]} section
            </h2>
          </div>

          <div
            className={`grid min-w-0 grid-cols-1 rounded-3xl border bg-white/75 shadow-sm dark:border-white/10 dark:bg-[#102127]/70 sm:grid-cols-2 ${
              section === "about"
                ? "gap-5 border-[#cfe4dc] p-4 sm:p-6"
                : "gap-4 border-[#dce7e4] p-5"
            }`}
          >
            <div className="flex justify-end sm:col-span-2">
              <ContentStatusBadge item={sectionData} />
            </div>
            {section === "home" && (
              <>
                <TextField
                  label="Name"
                  value={sectionData.name}
                  required
                  onChange={(value) => updateSection(section, "name", value)}
                />
                <TextField
                  label="Headline"
                  value={sectionData.headline}
                  onChange={(value) => updateSection(section, "headline", value)}
                />
                <MediaField
                  label="Profile photo"
                  asset={sectionData.photo}
                  accept="image/jpeg,image/png,image/webp"
                  busy={busy || uploading}
                  onUpload={(event) =>
                    uploadFiles(event, "home", "home", "photo")
                  }
                  onRemove={() =>
                    sectionData.photo &&
                    removeAsset("home", sectionData, sectionData.photo, "photo")
                  }
                />
                <MediaField
                  label="CV PDF"
                  asset={sectionData.resume}
                  accept="application/pdf"
                  isPdf
                  busy={busy || uploading}
                  onUpload={(event) =>
                    uploadFiles(event, "home", "home", "resume")
                  }
                  onRemove={() =>
                    sectionData.resume &&
                    removeAsset("home", sectionData, sectionData.resume, "resume")
                  }
                />
              </>
            )}

            {section === "about" && (
              <div className="sm:col-span-2 grid min-w-0 grid-cols-1 gap-4">
                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.85fr)]">
                  <div className="flex min-w-0 flex-col rounded-2xl border border-[#cfe4dc] bg-gradient-to-br from-[#f3fbf7] via-white to-[#edf8f3] p-4 dark:border-white/10 dark:from-[#12352f] dark:via-[#102127] dark:to-[#102b2b] sm:p-5">
                    <div className="mb-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
                        Your story
                      </p>
                      <p className="mt-1 text-sm text-[#65777a] dark:text-white/55">
                        Introduce yourself and share what you do.
                      </p>
                    </div>
                    <TextField
                      label="About / biography"
                      multiline
                      rows={6}
                      value={sectionData.bio}
                      onChange={(value) => updateSection(section, "bio", value)}
                      decoratedLabel
                      className="flex min-h-0 flex-1 flex-col"
                      controlClassName="min-h-56 flex-1 resize-y rounded-xl leading-6 lg:min-h-[24rem]"
                    />
                  </div>
                  <div className="min-w-0 space-y-4">
                    <div className="rounded-2xl border border-[#dce7e4] bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
                          Profile details
                        </p>
                        <p className="mt-1 text-sm text-[#65777a] dark:text-white/55">
                          The key facts visitors see on your About page.
                        </p>
                      </div>
                      <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextField
                          label="Position"
                          value={sectionData.position}
                          onChange={(value) => updateSection(section, "position", value)}
                          decoratedLabel
                        />
                        <TextField
                          label="Education"
                          value={sectionData.education}
                          onChange={(value) => updateSection(section, "education", value)}
                          decoratedLabel
                        />
                        <TextField
                          label="Location"
                          value={sectionData.location}
                          onChange={(value) => updateSection(section, "location", value)}
                          decoratedLabel
                          className="sm:col-span-2"
                        />
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#9bdcc8] bg-gradient-to-br from-[#f3fbf7] via-white to-[#eaf8f2] p-4 shadow-sm dark:border-[#2d705f] dark:from-[#123a31] dark:via-[#102127] dark:to-[#0d2024] sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
                            Your toolkit
                          </p>
                          <h3 className="mt-1 font-semibold text-[#20363a] dark:text-white/90">
                            Skills & strengths
                          </h3>
                          <p className="mt-1 text-sm text-[#65777a] dark:text-white/55">
                            Separate each skill with a comma.
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#c8e8dc] bg-white/80 px-3 py-1 text-xs font-semibold tabular-nums text-[#168e78] dark:border-white/10 dark:bg-white/5 dark:text-[#83e6ce]">
                          {Array.isArray(sectionData.skills)
                            ? sectionData.skills.length
                            : 0}{" "}
                          skills
                        </span>
                      </div>
                      <TextField
                        label="Skills"
                        multiline
                        rows={2}
                        value={(sectionData.skills || []).join(", ")}
                        onChange={(value) =>
                          updateSection(
                            section,
                            "skills",
                            value.split(",").map((skill) => skill.trim()).filter(Boolean),
                          )
                        }
                        className="mt-4"
                        decoratedLabel
                        controlClassName="min-h-20 resize-none rounded-xl leading-6"
                      />
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#dce7e4] bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
                        Personal touches
                      </p>
                      <h3 className="mt-1 font-semibold">More about you</h3>
                      <p className="mt-1 text-sm text-[#65777a] dark:text-white/60">
                        Add details like languages, interests, or work style. These show in My Perspective.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addAboutDetail}
                      className="shrink-0 rounded-xl border border-[#45b69a] bg-white px-4 py-2 text-sm font-semibold text-[#126d5b] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#e8f7f2] hover:shadow-md dark:border-[#327d70] dark:bg-white/5 dark:text-[#83e6ce] dark:hover:bg-[#123a34] motion-reduce:transform-none"
                    >
                      Add detail
                    </button>
                  </div>
                  {(Array.isArray(sectionData.details)
                    ? sectionData.details
                    : []
                  ).map((detail, index) => (
                    <div
                      key={index}
                      className="mt-4 grid min-w-0 grid-cols-1 items-end gap-3 rounded-xl border border-[#dce7e4] bg-[#f5f9f7] p-3 dark:border-white/10 dark:bg-white/5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:p-4"
                    >
                      <TextField
                        label="Label"
                        value={detail.label || ""}
                        onChange={(value) =>
                          updateAboutDetail(index, "label", value)
                        }
                        decoratedLabel
                      />
                      <TextField
                        label="Detail"
                        value={detail.value || ""}
                        onChange={(value) =>
                          updateAboutDetail(index, "value", value)
                        }
                        decoratedLabel
                      />
                      <button
                        type="button"
                        aria-label={`Remove detail ${index + 1}`}
                        onClick={() => removeAboutDetail(index)}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-[#b42318] transition hover:bg-[#fff0f0] dark:text-[#ffaaa8] dark:hover:bg-[#3b1e20]"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <AboutPhotoField
                  images={Array.isArray(sectionData.photos)
                    ? sectionData.photos
                    : []}
                  maximumImages={MAX_ABOUT_PHOTOS}
                  busy={busy || uploading}
                  onUpload={(event, photoIndex) =>
                    uploadFiles(
                      event,
                      "about",
                      "about",
                      "photos",
                      photoIndex,
                    )
                  }
                  onRemove={(asset) =>
                    removeAsset("about", sectionData, asset, "photos")
                  }
                  onMove={shiftAboutPhoto}
                />
              </div>
            )}

            {section === "contact" && (
              <>
                <TextField
                  label="Public email"
                  type="email"
                  value={sectionData.email}
                  onChange={(value) => updateSection(section, "email", value)}
                />
                <p className="text-sm leading-6 text-[#65777a] dark:text-white/60 sm:col-span-2">
                  Contact form messages are saved in the inbox below and sent
                  through Resend to the server&apos;s{" "}
                  <code className="rounded bg-[#e8f6f2] px-1.5 py-0.5 text-xs dark:bg-white/10">
                    CONTACT_EMAIL_TO
                  </code>{" "}
                  address.
                </p>
                <TextField
                  label="Location"
                  value={sectionData.location}
                  onChange={(value) => updateSection(section, "location", value)}
                />
                <TextField
                  label="Website URL"
                  type="url"
                  value={sectionData.website}
                  onChange={(value) => updateSection(section, "website", value)}
                />
                <div className="min-w-0 rounded-2xl border border-[#c8e8dc] bg-gradient-to-br from-[#f7fcfa] via-white to-[#edf8f3] p-4 dark:border-[#2d705f]/60 dark:from-[#12352f] dark:via-[#102127] dark:to-[#0d2024] sm:col-span-2 sm:p-5">
                  <div className="flex items-start gap-3 border-b border-[#dceee6] pb-4 dark:border-white/10">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#dff5eb] text-[#168e78] dark:bg-[#1b493d] dark:text-[#5be0bf]">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#183037] dark:text-white">Social media links</p>
                      <p className="mt-1 text-sm leading-6 text-[#65777a] dark:text-white/60">
                        Add complete profile URLs. Only filled links appear in the footer after publishing.
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 grid min-w-0 grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                    {socialPlatforms.map(({ field, label }, index) => (
                      <div
                        key={field}
                        className="animate-admin-enter min-w-0"
                        style={{ animationDelay: `${Math.min(index * 25, 150)}ms` }}
                      >
                        <TextField
                          label={`${label} URL`}
                          type="url"
                          value={sectionData[field]}
                          onChange={(value) => updateSection(section, field, value)}
                          className="text-sm font-medium text-[#40565a] transition-colors focus-within:text-[#168e78] dark:text-white/75 dark:focus-within:text-[#5be0bf] motion-reduce:transition-none [&>span]:mb-3 [&>span]:text-center"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex w-full flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={busy || uploading}
              onClick={() => saveSection(section)}
              className="inline-flex min-h-11 w-[calc(50%-0.375rem)] items-center justify-center whitespace-nowrap rounded-xl border border-[#45b69a] bg-[#e8f7f2] px-3 py-2 text-center text-xs font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] disabled:opacity-50 dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f] sm:w-40 sm:text-sm"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={busy || uploading}
              onClick={() => publishSection(section)}
              className="inline-flex min-h-11 w-[calc(50%-0.375rem)] items-center justify-center whitespace-nowrap rounded-xl bg-[#168e78] px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce] sm:w-40 sm:text-sm"
            >
              {busy ? "Working..." : "Publish changes"}
            </button>
            {sectionData.published && (
              <button
                type="button"
                disabled={busy || uploading}
                onClick={() => unpublishSection(section)}
                className="inline-flex min-h-11 w-[calc(50%-0.375rem)] items-center justify-center whitespace-nowrap rounded-xl border border-[#e4b54a] bg-[#fff7e6] px-3 py-2 text-center text-xs font-semibold text-[#8a5a00] transition hover:bg-[#ffefcc] disabled:opacity-50 dark:border-[#8c6925] dark:bg-[#3b2e13] dark:text-[#f6d27e] dark:hover:bg-[#493717] sm:w-40 sm:text-sm"
              >
                Unpublish
              </button>
            )}
            <button
              type="button"
              disabled={busy || uploading}
              onClick={() => removeSection(section)}
              className="inline-flex min-h-11 w-[calc(50%-0.375rem)] items-center justify-center whitespace-nowrap rounded-xl border border-[#ef9a9a] bg-[#fff0f0] px-3 py-2 text-center text-xs font-semibold text-[#b42318] transition hover:bg-[#ffe0e0] disabled:opacity-50 dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528] sm:w-40 sm:text-sm"
            >
              Delete section
            </button>
          </div>
          {section === "contact" && (
            <ContactInbox
              items={contactMessages}
              loading={contactMessagesLoading}
              error={contactMessagesError}
              busy={busy || uploading}
              onMarkHandled={markContactHandled}
              onDelete={deleteContactMessage}
            />
          )}
          {section === "home" && (
            <HighlightsManager
              items={items.highlights}
              loading={highlightsLoading}
              error={highlightsError}
              busy={busy || uploading}
              onAdd={() => addItem("highlights")}
              newItemId={
                newItemSelection?.section === "highlights"
                  ? newItemSelection.id
                  : null
              }
              onChange={(id, key, value) =>
                updateItem("highlights", id, key, value)
              }
              onUpload={(event, id) =>
                uploadFiles(event, "highlights", id, "image")
              }
              onRemoveImage={(item) =>
                item.image &&
                removeAsset("highlights", item, item.image, "image")
              }
              onImport={importContentDrafts}
              onPublishAll={publishAllHighlights}
              onSave={(item) => saveItem("highlights", item)}
              onPublish={(item) => publishItem("highlights", item)}
              onUnpublish={(item) => unpublishItem("highlights", item)}
              onDelete={(item) => removeItem("highlights", item)}
            />
          )}
        </div>
      ) : (section === "memories" || section === "lessons") &&
        workContentErrors[section] ? (
        <AdminNotice tone="error">{workContentErrors[section]}</AdminNotice>
      ) : sectionLoading ? (
        <AdminContentSkeleton section={section} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold">
              {section === "projects"
                ? "Projects"
                : section === "experience"
                  ? "Professional Experience"
                  : section === "memories"
                    ? "Work Memories"
                    : section === "lessons"
                      ? "Work Lessons"
                      : section === "workAchievements"
                        ? "Work Achievements"
                      : "Training & Certificates"}
            </h2>
            <button
              type="button"
              onClick={() => addItem(section)}
              className="rounded-lg bg-[#168e78] px-4 py-2 font-semibold text-white transition hover:bg-[#0f766e] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
            >
              Add{" "}
              {section === "projects"
                ? "project"
                : section === "experience"
                  ? "experience"
                  : section === "memories"
                    ? "memory album"
                    : section === "lessons"
                      ? "lesson"
                      : section === "workAchievements"
                        ? "work achievement"
                      : "certificate"}
            </button>
          </div>
          {["experience", "projects", "achievements", "lessons"].includes(
            section,
          ) && (
            <BulkContentImport
              key={`import-${section}`}
              section={section}
              busy={busy || uploading}
              onSave={importContentDrafts}
            />
          )}
          {items[section].length === 0 && (
            <p className="text-gray-600 dark:text-gray-300">
              No {section} yet. Add one to get started.
            </p>
          )}
          {["experience", "projects", "achievements", "workAchievements", "lessons"].includes(
            section,
          ) ? (
            <ContentItemsManager
              key={`items-${section}`}
              section={section}
              items={items[section]}
              newItemId={
                newItemSelection?.section === section
                  ? newItemSelection.id
                  : null
              }
              busy={busy || uploading}
              onChange={(id, key, value) => updateItem(section, id, key, value)}
              onUpload={(event, id, field, imageIndex) =>
                uploadFiles(event, section, id, field, imageIndex)
              }
              onReplaceImage={(event, id, imageIndex) =>
                uploadFiles(event, section, id, "images", imageIndex)
              }
              onRemoveImage={(item, asset) =>
                removeAsset(section, item, asset, "images")
              }
              onRemoveLogo={(item, asset) =>
                removeAsset(section, item, asset, "organizationLogo")
              }
              onRemoveDocument={(item, asset) =>
                removeAsset(section, item, asset, "document")
              }
              onMoveImage={(item, index, direction) =>
                shiftImage(section, item, index, direction)
              }
              onToggleHomepage={(id, selected) =>
                toggleHomepageSelection(section, id, selected)
              }
              onReorderHomepage={(id, position) =>
                reorderHomepageSelection(section, id, position)
              }
              onSave={(item) => saveItem(section, item)}
              onPublish={(item) => publishItem(section, item)}
              onUnpublish={(item) => unpublishItem(section, item)}
              onDelete={(item) => removeItem(section, item)}
            />
          ) : (
            <div className="space-y-6">
              {items[section].map((item) => (
                <ItemEditor
                  key={item.id}
                  section={section}
                  item={item}
                  busy={busy || uploading}
                  onChange={(key, value) =>
                    updateItem(section, item.id, key, value)
                  }
                  onUpload={(event, field, imageIndex) =>
                    uploadFiles(event, section, item.id, field, imageIndex)
                  }
                  onReplaceImage={(event, imageIndex) =>
                    uploadFiles(event, section, item.id, "images", imageIndex)
                  }
                  onRemoveImage={(asset) =>
                    removeAsset(section, item, asset, "images")
                  }
                  onRemoveLogo={(asset) =>
                    removeAsset(section, item, asset, "organizationLogo")
                  }
                  onMoveImage={(index, direction) =>
                    shiftImage(section, item, index, direction)
                  }
                  onSave={() => saveItem(section, item)}
                  onPublish={() => publishItem(section, item)}
                  onUnpublish={() => unpublishItem(section, item)}
                  onDelete={() => removeItem(section, item)}
                />
              ))}
            </div>
          )}
        </div>
      )}
      </div>
      </section>
      <PortfolioChatbot />
    </>
  );
}

function AdminSkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-[#dce7e4] dark:bg-white/10 ${className}`}
    />
  );
}

function AdminSessionSkeleton() {
  return (
    <section
      role="status"
      aria-label="Loading admin workspace"
      aria-busy="true"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12"
    >
      <span className="sr-only">Checking admin session...</span>
      <div aria-hidden="true" className="animate-pulse space-y-8">
        <div className="h-28 rounded-3xl border border-[#dce7e4] bg-white dark:border-white/10 dark:bg-[#102127]" />
        <div className="h-14 rounded-2xl border border-[#dce7e4] bg-white dark:border-white/10 dark:bg-[#102127]" />
        <div className="space-y-5">
          <div className="h-8 w-64 rounded-md bg-[#dce7e4] dark:bg-white/10" />
          <div className="h-72 rounded-2xl border border-[#dce7e4] bg-white dark:border-white/10 dark:bg-[#102127]" />
        </div>
      </div>
    </section>
  );
}

function AdminFieldSkeleton({ className = "", multiline = false }) {
  return (
    <div className={className}>
      <AdminSkeletonBlock className="h-3 w-28" />
      <AdminSkeletonBlock
        className={`mt-2 w-full rounded-lg ${multiline ? "h-32" : "h-11"}`}
      />
    </div>
  );
}

function AdminMediaFieldSkeleton({ document = false }) {
  return (
    <div className="min-w-0">
      <AdminSkeletonBlock className="mb-2 h-3 w-28" />
      <div className="flex min-h-[5.5rem] min-w-0 flex-wrap items-center gap-3 rounded-xl border border-[#dce7e4] bg-[#f7fbfa] p-3 dark:border-white/10 dark:bg-[#0b1c22]/70 sm:flex-nowrap">
        {document ? (
          <AdminSkeletonBlock className="h-12 w-12 shrink-0 rounded-lg" />
        ) : (
          <AdminSkeletonBlock className="h-16 w-16 shrink-0 rounded-lg" />
        )}
        <div className="min-w-0 flex-1">
          <AdminSkeletonBlock className="h-3 w-24" />
          <AdminSkeletonBlock className="mt-2 h-3 w-4/5" />
        </div>
        <div className="flex shrink-0 gap-2">
          <AdminSkeletonBlock className="h-10 w-16 rounded-lg" />
          <AdminSkeletonBlock className="h-10 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function AdminEditorSkeleton({ section }) {
  return (
    <div
      role="status"
      aria-label={`Loading ${section} editor`}
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">Loading {section} editor...</span>
      <div aria-hidden="true">
        <AdminSkeletonBlock className="h-8 w-56" />
        <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-[#dce7e4] bg-white/70 p-5 shadow-sm dark:border-white/10 dark:bg-[#102127]/70 sm:grid-cols-2">
          <div className="flex justify-end sm:col-span-2">
            <AdminSkeletonBlock className="h-7 w-24 rounded-full" />
          </div>

          {section === "home" ? (
            <>
              <AdminFieldSkeleton />
              <AdminFieldSkeleton />
              <AdminMediaFieldSkeleton />
              <AdminMediaFieldSkeleton document />
            </>
          ) : section === "about" ? (
            <>
              <AdminFieldSkeleton className="sm:col-span-2" multiline />
              <AdminFieldSkeleton />
              <AdminFieldSkeleton />
              <AdminFieldSkeleton />
              <div className="rounded-xl border border-[#dce7e4] p-4 dark:border-white/10 sm:col-span-2">
                <div className="flex items-center justify-between gap-4">
                  <AdminSkeletonBlock className="h-5 w-36" />
                  <AdminSkeletonBlock className="h-9 w-28 rounded-lg" />
                </div>
                {[0, 1].map((item) => (
                  <div
                    key={item}
                    className="mt-4 grid gap-3 rounded-lg bg-[#f5f9f7] p-3 dark:bg-white/5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]"
                  >
                    <AdminFieldSkeleton />
                    <AdminFieldSkeleton />
                    <AdminSkeletonBlock className="h-10 w-16 self-end rounded-lg" />
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#dce7e4] p-4 dark:border-white/10 sm:col-span-2">
                <div className="flex items-center justify-between gap-4">
                  <AdminSkeletonBlock className="h-5 w-28" />
                  <AdminSkeletonBlock className="h-9 w-28 rounded-lg" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[0, 1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="rounded-xl border border-[#dce7e4] p-2 dark:border-white/10"
                    >
                      <AdminSkeletonBlock className="h-28 w-full rounded-lg" />
                      <AdminSkeletonBlock className="mt-2 h-3 w-4/5" />
                    </div>
                  ))}
                </div>
              </div>
              <AdminFieldSkeleton className="sm:col-span-2" />
            </>
          ) : (
            <>
              <AdminFieldSkeleton />
              <div className="sm:col-span-2">
                <AdminSkeletonBlock className="h-4 w-full max-w-2xl" />
                <AdminSkeletonBlock className="mt-2 h-4 w-4/5 max-w-xl" />
              </div>
              <AdminFieldSkeleton />
              <AdminFieldSkeleton />
              <div className="rounded-2xl border border-[#dce7e4] p-4 dark:border-white/10 sm:col-span-2 sm:p-5">
                <AdminSkeletonBlock className="h-5 w-36" />
                <AdminSkeletonBlock className="mt-3 h-4 w-full max-w-xl" />
                <div className="mt-5 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                  {Array.from({ length: 20 }, (_, item) => (
                    <AdminFieldSkeleton key={item} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex w-full flex-wrap justify-center gap-3">
          {[0, 1, 2, 3].map((item) => (
            <AdminSkeletonBlock key={item} className="h-11 w-40 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

function AdminBulkImportSkeleton() {
  return (
    <div className="rounded-2xl border border-dashed border-[#9bcdbd] bg-[#f2faf7] p-5 dark:border-[#2d705f] dark:bg-[#102a26]">
      <AdminSkeletonBlock className="h-5 w-40" />
      <AdminSkeletonBlock className="mt-3 h-4 w-full max-w-3xl" />
      <AdminSkeletonBlock className="mt-2 h-4 w-4/5 max-w-2xl" />
      <AdminSkeletonBlock className="mt-4 h-10 w-36 rounded-lg" />
      <AdminSkeletonBlock className="mt-4 h-10 w-32 rounded-lg" />
      <AdminSkeletonBlock className="mt-4 h-36 w-full rounded-lg" />
      <AdminSkeletonBlock className="mt-3 h-3 w-4/5 max-w-2xl" />
      <AdminSkeletonBlock className="mt-4 h-10 w-36 rounded-lg" />
    </div>
  );
}

function AdminDraftCardSkeleton({ section }) {
  const isExperience = section === "experience";
  const isLesson = section === "lessons";

  return (
    <div className="flex min-h-56 snap-start flex-col justify-between rounded-xl border border-[#dce7e4] bg-white/80 p-3 shadow-sm dark:border-white/10 dark:bg-[#102127]/80">
      <div>
        <AdminSkeletonBlock className="mb-3 h-24 w-full rounded-lg" />
        <AdminSkeletonBlock className="h-5 w-24 rounded-full" />
        <AdminSkeletonBlock className="mt-3 h-4 w-4/5" />
        <AdminSkeletonBlock className="mt-2 h-3 w-2/3" />
        {isExperience && (
          <AdminSkeletonBlock className="mt-2 h-3 w-1/2" />
        )}
        {isLesson && (
          <AdminSkeletonBlock className="mt-2 h-3 w-3/5" />
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <AdminSkeletonBlock className="h-8 w-16 rounded-lg" />
        <AdminSkeletonBlock className="h-8 w-20 rounded-lg" />
      </div>
    </div>
  );
}

function AdminMemoryEditorSkeleton() {
  return (
    <div className="space-y-5 rounded-2xl border border-[#dce7e4] bg-white/70 p-5 shadow-sm dark:border-white/10 dark:bg-[#102127]/70 sm:p-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#e3ece8] pb-4 dark:border-white/10">
        <div className="min-w-0 flex-1">
          <AdminSkeletonBlock className="h-3 w-28" />
          <AdminSkeletonBlock className="mt-2 h-6 w-2/3" />
        </div>
        <AdminSkeletonBlock className="h-7 w-24 rounded-full" />
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
        <div className="space-y-4">
          <AdminFieldSkeleton />
          <div>
            <AdminSkeletonBlock className="h-3 w-24" />
            <AdminSkeletonBlock className="mt-2 h-48 w-full rounded-xl" />
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-[#dce7e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
          <AdminSkeletonBlock className="h-5 w-32" />
          <AdminSkeletonBlock className="h-4 w-3/4" />
          <AdminFieldSkeleton />
          <AdminFieldSkeleton />
          <AdminSkeletonBlock className="h-12 w-full rounded-xl" />
        </div>
      </div>
      <div className="rounded-xl border border-[#dce7e4] p-4 dark:border-white/10">
        <div className="flex items-center justify-between gap-4">
          <AdminSkeletonBlock className="h-5 w-28" />
          <AdminSkeletonBlock className="h-9 w-28 rounded-lg" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <AdminSkeletonBlock
              key={item}
              className="aspect-[4/3] rounded-lg"
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-[#dce7e4] pt-4 dark:border-white/10">
        {[0, 1, 2, 3].map((item) => (
          <AdminSkeletonBlock key={item} className="h-10 w-28 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function AdminContentSkeleton({ section }) {
  const hasBulkImport = ["experience", "projects", "achievements", "lessons"].includes(section);

  return (
    <div
      role="status"
      aria-label={`Loading ${section} drafts`}
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">Loading {section} drafts...</span>
      <div aria-hidden="true">
        <div className="flex items-center justify-between gap-4">
          <AdminSkeletonBlock className="h-8 w-64 max-w-[65%]" />
          <AdminSkeletonBlock className="h-10 w-32 rounded-lg" />
        </div>
        {hasBulkImport ? (
          <>
            <div className="mt-6">
              <AdminBulkImportSkeleton />
            </div>
            <div className="mt-6 grid auto-cols-[80%] grid-flow-col gap-3 overflow-hidden pb-2 sm:auto-cols-[48%] lg:auto-cols-[31%] xl:auto-cols-[18.5%]">
              {[0, 1, 2, 3, 4].map((item) => (
                <AdminDraftCardSkeleton key={item} section={section} />
              ))}
            </div>
          </>
        ) : section === "memories" ? (
          <div className="mt-6 space-y-5">
            {[0, 1].map((item) => (
              <AdminMemoryEditorSkeleton key={item} />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid auto-cols-[80%] grid-flow-col gap-3 overflow-hidden pb-2 sm:auto-cols-[48%] lg:auto-cols-[31%] xl:auto-cols-[18.5%]">
            {[0, 1, 2, 3, 4].map((item) => (
              <AdminDraftCardSkeleton key={item} section={section} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function formatScheduleCountdown(targetMs, now) {
  const totalMinutes = Math.max(0, Math.ceil((targetMs - now) / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];

  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes || parts.length === 0) parts.push(`${minutes}m`);
  return parts.join(" ");
}

function getPendingHighlightItems(items) {
  return items.filter(
    (item) =>
      !item.published &&
      !["unpublished", "unsaved"].includes(item.status),
  );
}

function HighlightKindBadge({ kind }) {
  const isHoliday = kind === "holiday";
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
        isHoliday
          ? "bg-[#fff4df] text-[#8a5a00] dark:bg-[#3b3018] dark:text-[#f6d27e]"
          : "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]"
      }`}
    >
      {isHoliday ? "Holiday" : "Event"}
    </span>
  );
}

function HighlightsManager({
  items,
  newItemId,
  loading,
  error,
  busy,
  onImport,
  onPublishAll,
  onAdd,
  onChange,
  onUpload,
  onRemoveImage,
  onSave,
  onPublish,
  onUnpublish,
  onDelete,
}) {
  const [scheduleNow, setScheduleNow] = useState(0);
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const cardListRef = useRef(null);
  const itemCardRefs = useRef(new Map());
  const editorRef = useRef(null);
  const openItemEditor = (itemId) => {
    setFilter("all");
    setEditingId(itemId);
  };
  const pendingItems = getPendingHighlightItems(items);
  const pendingReadiness = pendingItems.map((item) => ({
    item,
    issue: getHighlightPublishIssue(item),
  }));
  const readyPendingCount = pendingReadiness.filter(
    ({ issue }) => !issue,
  ).length;
  const blockedPendingCount = pendingReadiness.length - readyPendingCount;
  const publishedItems = items.filter((item) => item.published);
  const unpublishedItems = items.filter(
    (item) => !item.published && item.status === "unpublished",
  );
  const visibleItems =
    filter === "pending"
      ? pendingItems
      : filter === "published"
        ? publishedItems
        : filter === "unpublished"
          ? unpublishedItems
          : items;
  const editingItem = visibleItems.find((item) => item.id === editingId);
  const filters = [
    { id: "all", label: "All", count: items.length },
    { id: "pending", label: "Pending", count: pendingItems.length },
    { id: "published", label: "Published", count: publishedItems.length },
    {
      id: "unpublished",
      label: "Unpublished",
      count: unpublishedItems.length,
    },
  ];
  const scheduledItems = visibleItems
    .map((item) => ({ item, schedule: getHighlightSchedule(item) }))
    .filter(({ schedule }) => schedule);
  const upcomingItems =
    scheduleNow === 0
      ? []
      : scheduledItems
          .filter(({ schedule }) => schedule.startMs > scheduleNow)
          .sort((left, right) => left.schedule.startMs - right.schedule.startMs);

  useEffect(() => {
    const updateTime = () => setScheduleNow(Date.now());
    updateTime();
    const intervalId = window.setInterval(updateTime, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!newItemId) return;
    setFilter("all");
    setEditingId(newItemId);
    cardListRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [newItemId]);

  useEffect(() => {
    if (!editingId) return;
    const cardList = cardListRef.current;
    const editingCard = itemCardRefs.current.get(editingId);
    if (cardList && editingCard) {
      const listBounds = cardList.getBoundingClientRect();
      const cardBounds = editingCard.getBoundingClientRect();
      cardList.scrollTo({
        left:
          cardList.scrollLeft + cardBounds.left - listBounds.left - 8,
        behavior: "smooth",
      });
    }
    editorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [editingId]);

  return (
    <section className="space-y-4 rounded-2xl border border-[#dce7e4] bg-[#f7fbfa] p-5 dark:border-white/10 dark:bg-[#0b1c22]/70">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">Holidays &amp; Events</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#65777a] dark:text-white/60">
            Set when each holiday or event starts and ends. Upcoming items are
            previewed here; published items appear on your homepage only during
            their schedule. Times use Philippines time.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onAdd}
          className="rounded-lg bg-[#168e78] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
        >
          Add holiday or event
        </button>
      </div>

      <BulkContentImport
        section="highlights"
        busy={busy}
        onSave={onImport}
      />

      {error ? (
        <AdminNotice tone="error">{error}</AdminNotice>
      ) : loading ? (
        <div
          role="status"
          aria-label="Loading holidays and events"
          aria-busy="true"
          className="grid auto-cols-[80%] grid-flow-col gap-3 overflow-hidden pb-2 sm:auto-cols-[48%] lg:auto-cols-[31%] xl:auto-cols-[18.5%]"
        >
          <span className="sr-only">Loading holidays and events...</span>
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              aria-hidden="true"
              className="min-h-64 rounded-xl border border-[#dce7e4] bg-white/80 p-3 shadow-sm dark:border-white/10 dark:bg-[#102127]/80"
            >
              <AdminSkeletonBlock className="mb-3 h-24 w-full rounded-lg" />
              <div className="flex flex-wrap gap-1.5">
                <AdminSkeletonBlock className="h-5 w-16 rounded-full" />
                <AdminSkeletonBlock className="h-5 w-20 rounded-full" />
              </div>
              <AdminSkeletonBlock className="mt-3 h-4 w-4/5" />
              <AdminSkeletonBlock className="mt-2 h-3 w-full" />
              <div className="mt-5 flex gap-2">
                <AdminSkeletonBlock className="h-8 w-16 rounded-lg" />
                <AdminSkeletonBlock className="h-8 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#cbd9d5] bg-white/70 px-4 py-6 text-center text-sm text-[#65777a] dark:border-white/15 dark:bg-white/[0.03] dark:text-white/55">
          No holidays or events yet. Add one to get started.
        </p>
      ) : null}

      {!loading && !error && items.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter holidays and events by status"
            className="flex flex-wrap gap-2"
          >
            {filters.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                onClick={() => {
                  setFilter(option.id);
                  setEditingId(null);
                }}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  filter === option.id
                    ? "border-[#168e78] bg-[#eaf8f2] text-[#11654f] dark:border-[#5be0bf] dark:bg-[#123a31] dark:text-[#a7eed9]"
                    : "border-[#dce7e4] text-[#5b6d70] hover:border-[#9bdcc8] dark:border-white/10 dark:text-white/65 dark:hover:border-[#2d705f]"
                }`}
              >
                {option.label}{" "}
                <span className="ml-1 text-xs opacity-70">{option.count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || readyPendingCount === 0}
              onClick={() => onPublishAll(items)}
              className="rounded-lg bg-[#168e78] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
            >
              Publish ready items ({readyPendingCount})
            </button>
            {blockedPendingCount > 0 && (
              <span
                title="Some pending items need a poster or other required details. They will stay pending."
                className="rounded-full bg-[#fff4df] px-3 py-1.5 text-xs font-medium text-[#8a5a00] dark:bg-[#3b3018] dark:text-[#f6d27e]"
              >
                {blockedPendingCount} need attention
              </span>
            )}
          </div>
        </div>
      )}

      {upcomingItems.length > 0 && (
        <div className="rounded-2xl border border-[#9bdcc8] bg-gradient-to-br from-[#eaf8f2] to-[#f7fbfa] p-4 dark:border-[#2d705f] dark:from-[#123a31] dark:to-[#102127] sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-semibold text-[#183037] dark:text-white">
                Upcoming holidays &amp; events
              </h4>
              <p className="mt-1 text-sm text-[#65777a] dark:text-white/60">
                Preview what is scheduled to appear next.
              </p>
            </div>
            <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#126d5b] dark:bg-white/10 dark:text-[#a7eed9]">
              {upcomingItems.length} upcoming
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {upcomingItems.map(({ item, schedule }) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Edit ${item.kind === "holiday" ? "holiday" : "event"}: ${item.title || "Untitled event"}`}
                onClick={() => openItemEditor(item.id)}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-[#dce7e4] bg-white/80 p-3 text-left transition hover:border-[#21b995] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/10 dark:bg-[#102127]/80 dark:hover:border-[#5be0bf] dark:focus-visible:outline-[#5be0bf]"
              >
                {item.image?.url ? (
                  <PortfolioImage
                    url={item.image.url}
                    alt={`${item.title || "Upcoming event"} ${
                      item.kind === "holiday" ? "holiday" : "event"
                    } poster`}
                    objectFit="contain"
                    transparent
                    className="h-20 w-16 shrink-0 rounded-lg bg-transparent"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="grid h-20 w-16 shrink-0 place-items-center rounded-lg bg-[#dceee9] text-[9px] font-bold tracking-wider text-[#126d5b] dark:bg-[#153932] dark:text-[#a7eed9]"
                  >
                    {item.kind === "holiday" ? "HOLIDAY" : "EVENT"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <HighlightKindBadge kind={item.kind} />
                    <p className="truncate font-semibold text-[#183037] dark:text-white">
                      {item.title || "Untitled event"}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-[#65777a] dark:text-white/60">
                    {formatManilaSchedule(schedule)}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-[#126d5b] dark:text-[#83e6ce]">
                    Starts in {formatScheduleCountdown(schedule.startMs, scheduleNow)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {!loading &&
        !error &&
        items.length > 0 &&
        visibleItems.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#cbd9d5] bg-white/70 px-4 py-6 text-center text-sm text-[#65777a] dark:border-white/15 dark:bg-white/[0.03] dark:text-white/55">
            No {filter} holidays or events.
          </p>
        )}

      {!loading && !error && visibleItems.length > 0 && (
        <div className="space-y-4">
          <div
            ref={cardListRef}
            role="list"
            aria-label="Holiday and event items"
            className="grid auto-cols-[80%] grid-flow-col gap-3 overflow-x-auto p-2 snap-x snap-mandatory sm:auto-cols-[48%] lg:auto-cols-[31%] xl:auto-cols-[18.5%]"
          >
            {visibleItems.map((item) => (
              <article
                key={item.id}
                ref={(element) => {
                  if (element) {
                    itemCardRefs.current.set(item.id, element);
                  } else {
                    itemCardRefs.current.delete(item.id);
                  }
                }}
                role="listitem"
                className={`relative flex min-h-64 snap-start flex-col justify-between rounded-xl border p-3 shadow-sm transition ${
                  editingId === item.id
                    ? "border-2 border-[#d99828] bg-[#fff4d8] shadow-md dark:border-[#f3c35f] dark:bg-[#453417]"
                    : "border-[#dce7e4] bg-white/80 hover:border-[#21b995] dark:border-white/10 dark:bg-[#102127]/80 dark:hover:border-[#5be0bf]"
                }`}
              >
                <div>
                  <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-lg bg-[#e8f6f2] dark:bg-[#123a31]">
                    {item.image?.url ? (
                      <PortfolioImage
                        url={item.image.url}
                        alt={`${item.title || "Holiday or event"} poster`}
                        objectFit="contain"
                        transparent
                        className="h-full w-full"
                      />
                    ) : (
                      <span className="text-xs font-bold tracking-wider text-[#126d5b] dark:text-[#a7eed9]">
                        {item.kind === "holiday" ? "HOLIDAY" : "EVENT"}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <HighlightKindBadge kind={item.kind} />
                    <ContentStatusBadge item={item} />
                  </div>
                  <h4 className="mt-2 line-clamp-2 min-h-12 break-words font-semibold text-[#183037] dark:text-white">
                    {item.title || "New holiday or event"}
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-[#65777a] dark:text-white/60">
                    {getHighlightSchedule(item)
                      ? formatManilaSchedule(getHighlightSchedule(item))
                      : "Set a valid schedule"}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${item.kind === "holiday" ? "holiday" : "event"}: ${item.title || "Untitled event"}`}
                  onClick={() => openItemEditor(item.id)}
                  className="absolute inset-0 z-10 cursor-pointer rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d99828] dark:focus-visible:outline-[#f3c35f]"
                />
                <div className="relative z-20 mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={editingId === item.id}
                    onClick={() =>
                      setEditingId((current) =>
                        current === item.id ? null : item.id,
                      )
                    }
                    className="rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-3 py-1.5 text-xs font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]"
                  >
                    {editingId === item.id ? "Editing" : "Edit"}
                  </button>
                  {!item.published && item.status !== "unsaved" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPublish(item)}
                      className="rounded-lg bg-[#168e78] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
                    >
                      {item.status === "unpublished" ? "Republish" : "Publish"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {editingItem && (
            <div ref={editorRef} className="scroll-mt-6">
              <HighlightEditor
                item={editingItem}
                scheduleNow={scheduleNow}
                busy={busy}
                onChange={onChange}
                onUpload={onUpload}
                onRemoveImage={onRemoveImage}
                onSave={onSave}
                onPublish={onPublish}
                onUnpublish={onUnpublish}
                onDelete={onDelete}
                onClose={() => setEditingId(null)}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function HighlightEditor({
  item,
  scheduleNow,
  busy,
  onChange,
  onUpload,
  onRemoveImage,
  onSave,
  onPublish,
  onUnpublish,
  onDelete,
  onClose,
}) {
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const schedule = getHighlightSchedule(item);
  const scheduleStatus =
    !schedule
      ? "Set schedule"
      : scheduleNow < schedule.startMs
        ? "Upcoming"
        : isHighlightEnded(item, scheduleNow)
          ? "Ended · hidden from homepage"
          : item.published
            ? "Live now"
            : "Within schedule · draft";
  const isLive = scheduleStatus === "Live now";

  useEffect(() => {
    try {
      setPreviewEnabled(
        Boolean(readHighlightPreview(window.sessionStorage, item.id)),
      );
    } catch (previewStorageError) {
      console.error("Could not read the homepage preview:", previewStorageError);
      setPreviewError("The homepage preview could not be loaded in this browser.");
    }
  }, [item.id]);

  useEffect(() => {
    if (!previewEnabled) return;
    try {
      window.sessionStorage.setItem(
        HIGHLIGHT_PREVIEW_STORAGE_KEY,
        JSON.stringify(createHighlightPreview(item)),
      );
      setPreviewError("");
    } catch (previewStorageError) {
      console.error("Could not save the homepage preview:", previewStorageError);
      setPreviewError("The homepage preview could not be saved in this browser.");
    }
  }, [item, previewEnabled]);

  const handlePreviewChange = (event) => {
    const enabled = event.target.checked;
    if (!enabled) {
      try {
        window.sessionStorage.removeItem(HIGHLIGHT_PREVIEW_STORAGE_KEY);
        setPreviewError("");
      } catch (previewStorageError) {
        console.error("Could not clear the homepage preview:", previewStorageError);
        setPreviewError("The homepage preview could not be cleared in this browser.");
        return;
      }
    }
    setPreviewEnabled(enabled);
  };

  const handleOpenPreview = () => {
    let previewWindow;
    try {
      previewWindow = window.open("about:blank", "_blank");
      if (!previewWindow) {
        throw new Error("The browser blocked opening a new tab.");
      }

      previewWindow.sessionStorage.setItem(
        HIGHLIGHT_PREVIEW_STORAGE_KEY,
        JSON.stringify(createHighlightPreview(item)),
      );
      previewWindow.opener = null;
      window.sessionStorage.removeItem(HIGHLIGHT_PREVIEW_STORAGE_KEY);
      previewWindow.location.replace(
        `/?previewHighlight=${encodeURIComponent(item.id)}`,
      );
      setPreviewEnabled(false);
      setPreviewError("");
    } catch (previewStorageError) {
      previewWindow?.close();
      console.error("Could not open the homepage preview:", previewStorageError);
      setPreviewError(
        "Could not open the preview. Allow pop-ups for this site and try again.",
      );
    }
  };

  return (
    <article className="space-y-4 rounded-xl border border-[#dce7e4] bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-[#102127]/80 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="break-words text-lg font-semibold">
            {item.title || "New holiday or event"}
          </h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <HighlightKindBadge kind={item.kind} />
            <ContentStatusBadge item={item} />
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${
                isLive
                  ? "border-[#f2aaa5] bg-gradient-to-r from-[#fff1ef] to-[#ffe1de] text-[#b42318] shadow-[0_3px_12px_rgba(180,35,24,0.14)] dark:border-[#8f393b] dark:from-[#482127] dark:to-[#351b20] dark:text-[#ffaaa8] dark:shadow-[0_3px_14px_rgba(239,68,68,0.18)]"
                  : "border-[#dce7e4] bg-[#f7fbfa] text-[#526e6b] dark:border-white/10 dark:bg-white/5 dark:text-white/70"
              }`}
            >
              {isLive && (
                <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#ef4444]/60 motion-reduce:animate-none" />
                  <span className="relative h-2.5 w-2.5 rounded-full bg-[#dc2626] ring-2 ring-white dark:bg-[#ff7777] dark:ring-[#421f24]" />
                </span>
              )}
              {isLive ? "LIVE NOW" : scheduleStatus}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close editor"
          title="Close editor"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#dce7e4] bg-white/80 text-[#65777a] shadow-sm transition hover:-translate-y-0.5 hover:border-[#ef9a9a] hover:bg-[#fff0f0] hover:text-[#b42318] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/10 dark:bg-white/5 dark:text-white/65 dark:hover:border-[#78383b] dark:hover:bg-[#3b1e20] dark:hover:text-[#ffaaa8] dark:focus-visible:outline-[#5be0bf]"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
            <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          </svg>
          <span className="sr-only">Close editor</span>
        </button>
      </div>
      <div className="space-y-5">
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="group/field relative min-w-0">
            <AdminFieldLabel id="highlight-type-label">Type</AdminFieldLabel>
            <AccessibleDropdown
              ariaLabelledBy="highlight-type-label"
              options={[
                { value: "holiday", label: "Holiday" },
                { value: "event", label: "Event" },
              ]}
              value={item.kind || "event"}
              onChange={(value) => onChange(item.id, "kind", value)}
              triggerClassName="shadow-sm hover:shadow-[0_4px_14px_rgba(16,54,48,0.08)]"
            />
          </div>
          <TextField
            label="Title"
            required
            value={item.title}
            onChange={(value) => onChange(item.id, "title", value)}
            decoratedLabel
          />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Link (optional)"
            type="url"
            value={item.link}
            onChange={(value) => onChange(item.id, "link", value)}
            decoratedLabel
            className="sm:col-span-2"
          />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <ManilaDateTimePicker
            label="Show from (Philippines time)"
            value={item.startsAt}
            onChange={(value) => onChange(item.id, "startsAt", value)}
          />
          <ManilaDateTimePicker
            label="Show until (Philippines time)"
            value={item.endsAt}
            onChange={(value) => onChange(item.id, "endsAt", value)}
          />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="About this holiday or event (optional)"
            multiline
            value={item.description}
            onChange={(value) => onChange(item.id, "description", value)}
            decoratedLabel
          />
          <TextField
            label="Why does it matter to the world or our community? (optional)"
            multiline
            value={item.significance}
            onChange={(value) => onChange(item.id, "significance", value)}
            decoratedLabel
          />
        </div>
        <p className="text-xs leading-5 text-[#65777a] dark:text-white/55">
          The holiday or event is shown through the selected end minute, then
          automatically hidden from the homepage. It remains saved here.
        </p>
        <MediaField
          label="Poster or image (JPG, PNG, WEBP, or GIF; 5 MB max)"
          asset={item.image}
          accept="image/jpeg,image/png,image/webp,image/gif"
          busy={busy}
          onUpload={(event) => onUpload(event, item.id)}
          onRemove={() => onRemoveImage(item)}
        />
        <div className="flex flex-col gap-4 rounded-2xl border border-[#9bdcc8] bg-gradient-to-br from-[#f0fbf6] to-[#e6f6ef] p-4 shadow-sm dark:border-[#2d705f] dark:from-[#123a31]/80 dark:to-[#102127] sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="flex min-w-0 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={previewEnabled}
              onChange={handlePreviewChange}
              className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#168e78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168e78] focus-visible:ring-offset-2 dark:focus-visible:ring-[#5be0bf] dark:focus-visible:ring-offset-[#102127]"
            />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#183037] dark:text-white">
                Preview on my homepage
              </span>
              <span className="mt-1 block max-w-xl text-xs font-normal leading-5 text-[#526e6b] dark:text-white/65">
                Private preview in a new tab. Your scheduled dates and
                publication status stay unchanged.
              </span>
            </span>
          </label>
          {previewEnabled && (
            <button
              type="button"
              onClick={handleOpenPreview}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#168e78] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#0f766e] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce] dark:focus-visible:outline-[#5be0bf]"
            >
              Open homepage preview
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <path d="M11 4h5v5m0-5-7 7M14 11v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
              </svg>
            </button>
          )}
          {previewError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
              {previewError}
            </p>
          )}
        </div>
      </div>
      <div
        className={`grid gap-2 border-t border-[#dce7e4] pt-4 dark:border-white/10 ${
          item.published ? "grid-cols-2" : "grid-cols-3"
        } sm:flex sm:flex-wrap sm:items-center`}
      >
        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(item)}
          className="min-w-0 rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-2 py-2 text-xs font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] disabled:opacity-50 dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f] sm:px-3 sm:text-sm"
        >
          Save draft
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onPublish(item)}
          aria-label="Publish on homepage"
          className="min-w-0 rounded-lg bg-[#168e78] px-2 py-2 text-xs font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce] sm:px-3 sm:text-sm"
        >
          <span className="sm:hidden">Publish</span>
          <span className="hidden sm:inline">Publish on homepage</span>
        </button>
        {item.published && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUnpublish(item)}
            className="min-w-0 rounded-lg border border-[#e4b54a] bg-[#fff7e6] px-2 py-2 text-xs font-semibold text-[#8a5a00] transition hover:bg-[#ffefcc] disabled:opacity-50 dark:border-[#8c6925] dark:bg-[#3b2e13] dark:text-[#f6d27e] dark:hover:bg-[#493717] sm:px-3 sm:text-sm"
          >
            Unpublish
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(item)}
          className="min-w-0 rounded-lg border border-[#ef9a9a] bg-[#fff0f0] px-2 py-2 text-xs font-semibold text-[#b42318] transition hover:bg-[#ffe0e0] disabled:opacity-50 dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528] sm:ml-auto sm:px-3 sm:text-sm"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

function ContactInbox({
  items,
  loading,
  error,
  busy,
  onMarkHandled,
  onDelete,
}) {
  const [filter, setFilter] = useState("new");
  const newCount = items.filter((item) => item.status !== "handled").length;
  const handledCount = items.length - newCount;
  const counts = {
    new: newCount,
    handled: handledCount,
    all: items.length,
  };
  const filters = [
    ["new", "New"],
    ["handled", "Handled"],
    ["all", "All"],
  ];
  const visibleItems =
    filter === "all"
      ? items
      : items.filter((item) =>
          filter === "new" ? item.status !== "handled" : item.status === "handled",
        );

  return (
    <section className="space-y-5 rounded-2xl border border-[#dce7e4] bg-[#f7fbfa] p-5 dark:border-white/10 dark:bg-[#0b1c22]/70 sm:p-6">
      <div>
        <h3 className="text-xl font-semibold">Contact inbox</h3>
        <p className="mt-1 text-sm leading-6 text-[#65777a] dark:text-white/60">
          Messages are saved here. When email notifications are configured,
          reply directly from your email app.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter contact requests">
        {filters.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              filter === id
                ? "border-[#168e78] bg-[#eaf8f2] text-[#11654f] dark:border-[#5be0bf] dark:bg-[#123a31] dark:text-[#a7eed9]"
                : "border-[#dce7e4] text-[#5b6d70] hover:border-[#9bdcc8] dark:border-white/10 dark:text-white/65 dark:hover:border-[#2d705f]"
            }`}
          >
            {label} <span className="ml-1 text-xs opacity-70">{counts[id]}</span>
          </button>
        ))}
      </div>

      {error ? (
        <AdminNotice tone="error">{error}</AdminNotice>
      ) : loading ? (
        <div
          role="status"
          aria-label="Loading contact requests"
          aria-busy="true"
          className="space-y-3"
        >
          <span className="sr-only">Loading contact requests...</span>
          {[0, 1].map((item) => (
            <div
              key={item}
              aria-hidden="true"
              className="rounded-2xl border border-[#dce7e4] bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-[#102127]/80 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <AdminSkeletonBlock className="h-6 w-36 rounded-full" />
                  <AdminSkeletonBlock className="mt-4 h-3 w-24" />
                  <AdminSkeletonBlock className="mt-2 h-5 w-3/4" />
                </div>
                <AdminSkeletonBlock className="h-6 w-20 rounded-full" />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[0, 1].map((detail) => (
                  <div
                    key={detail}
                    className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/60"
                  >
                    <AdminSkeletonBlock className="h-3 w-32" />
                    <AdminSkeletonBlock className="mt-3 h-4 w-full" />
                    <AdminSkeletonBlock className="mt-2 h-4 w-5/6" />
                    <AdminSkeletonBlock className="mt-2 h-4 w-4/5" />
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[0, 1].map((detail) => (
                  <div
                    key={detail}
                    className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] px-4 py-3 dark:border-white/10 dark:bg-[#0b1c22]/60"
                  >
                    <AdminSkeletonBlock className="h-3 w-20" />
                    <AdminSkeletonBlock className="mt-2 h-4 w-3/4" />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5eeea] pt-4 dark:border-white/10">
                <AdminSkeletonBlock className="h-3 w-36" />
                <div className="flex gap-2">
                  <AdminSkeletonBlock className="h-9 w-28 rounded-lg" />
                  <AdminSkeletonBlock className="h-9 w-20 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#cbd9d5] px-5 py-8 text-center text-sm text-[#667779] dark:border-white/15 dark:text-white/55">
          {items.length === 0
            ? "No contact requests yet."
            : `No ${filter} contact requests.`}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const submittedDate = item.submittedAt?.toDate?.();
            const categoryLabel = {
              project: "Website or project help",
              opportunity: "Job opportunity",
              collaboration: "Collaboration",
              suggestion: "Suggestion or feedback",
              other: "Other",
            }[item.category] || "Other";
            const dateLabel = submittedDate
              ? new Intl.DateTimeFormat("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(submittedDate)
              : "Submission date unavailable";

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#dce7e4] bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-[#102127]/80 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-flex rounded-full bg-[#e8f6f7] px-2.5 py-1 text-xs font-semibold capitalize text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]">
                      {categoryLabel}
                    </span>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#65777a] dark:text-white/50">
                      Request title
                    </p>
                    <h4 className="mt-1 break-words font-semibold text-[#183037] dark:text-white">
                      {item.subject}
                    </h4>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.status === "handled"
                        ? "bg-[#e6f7ef] text-[#14734f] dark:bg-[#153c30] dark:text-[#8de1ba]"
                        : "bg-[#fff4df] text-[#8a5a00] dark:bg-[#3b3018] dark:text-[#f6d27e]"
                    }`}
                  >
                    {item.status === "handled" ? "Handled" : "New"}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/60">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#65777a] dark:text-white/50">
                      What they want done
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-[#52676a] dark:text-white/70">
                      {item.details || "Not included in this older submission."}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/60">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#65777a] dark:text-white/50">
                      Why / purpose
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-[#52676a] dark:text-white/70">
                      {item.message}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] px-4 py-3 dark:border-white/10 dark:bg-[#0b1c22]/60">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#65777a] dark:text-white/50">
                      From
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-[#183037] dark:text-white">
                      {item.name}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e5eeea] bg-[#f7fbfa] px-4 py-3 dark:border-white/10 dark:bg-[#0b1c22]/60">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#65777a] dark:text-white/50">
                      Email
                    </p>
                    <p className="mt-1 break-all text-sm text-[#126d5b] dark:text-[#83e6ce]">
                      {item.email}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#81908e] dark:text-white/40">
                  {dateLabel}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e5eeea] pt-4 dark:border-white/10">
                  {item.status !== "handled" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onMarkHandled(item)}
                      className="rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-3 py-2 text-sm font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] disabled:opacity-50 dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]"
                    >
                      Mark handled
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete(item)}
                    className="rounded-lg border border-[#ef9a9a] bg-[#fff0f0] px-3 py-2 text-sm font-semibold text-[#b42318] transition hover:bg-[#ffe0e0] disabled:opacity-50 dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528]"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function FeedbackManager({
  items,
  loading,
  busy,
  onPublish,
  onUnpublish,
  onDelete,
}) {
  const [filter, setFilter] = useState("pending");
  const pendingCount = items.filter(
    (item) => !["published", "unpublished"].includes(item.status),
  ).length;
  const publishedCount = items.filter(
    (item) => item.status === "published",
  ).length;
  const unpublishedCount = items.filter(
    (item) => item.status === "unpublished",
  ).length;
  const counts = {
    all: items.length,
    pending: pendingCount,
    published: publishedCount,
    unpublished: unpublishedCount,
  };
  const filters = [
    ["pending", "Pending"],
    ["published", "Published"],
    ["unpublished", "Unpublished"],
    ["all", "All"],
  ];
  const visibleItems =
    filter === "all"
      ? items
      : items.filter((item) =>
          filter === "pending"
            ? !["published", "unpublished"].includes(item.status)
            : item.status === filter,
        );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold">Feedback inbox</h2>
        <p className="mt-1 text-sm text-[#667779] dark:text-white/55">
          Review submissions here. Only feedback you publish is shown on the homepage.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              filter === id
                ? "border-[#168e78] bg-[#eaf8f2] text-[#11654f] dark:border-[#5be0bf] dark:bg-[#123a31] dark:text-[#a7eed9]"
                : "border-[#dce7e4] text-[#5b6d70] hover:border-[#9bdcc8] dark:border-white/10 dark:text-white/65 dark:hover:border-[#2d705f]"
            }`}
          >
            {label} <span className="ml-1 text-xs opacity-70">{counts[id]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div
          role="status"
          aria-label="Loading feedback submissions"
          aria-busy="true"
          className="space-y-4"
        >
          <span className="sr-only">Loading feedback submissions...</span>
          {[0, 1].map((item) => (
            <div
              key={item}
              aria-hidden="true"
              className="rounded-2xl border border-[#dce7e4] bg-white/70 p-5 shadow-sm dark:border-white/10 dark:bg-[#102127]/70"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <AdminSkeletonBlock className="h-5 w-36" />
                  <AdminSkeletonBlock className="mt-2 h-3 w-24" />
                </div>
                <AdminSkeletonBlock className="h-6 w-28 rounded-full" />
              </div>
              <AdminSkeletonBlock className="mt-5 h-4 w-full" />
              <AdminSkeletonBlock className="mt-2 h-4 w-5/6" />
              <AdminSkeletonBlock className="mt-2 h-4 w-4/5" />
              <AdminSkeletonBlock className="mt-4 h-3 w-36" />
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e5eeea] pt-4 dark:border-white/10">
                <AdminSkeletonBlock className="h-9 w-28 rounded-lg" />
                <AdminSkeletonBlock className="h-9 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#cbd9d5] px-5 py-8 text-center text-sm text-[#667779] dark:border-white/15 dark:text-white/55">
          {items.length === 0
            ? "No feedback submissions yet."
            : `No ${filter} feedback.`}
        </p>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const published = item.status === "published";
            const unpublished = item.status === "unpublished";
            const statusClass = published
              ? "bg-[#e6f7ef] text-[#14734f] dark:bg-[#153c30] dark:text-[#8de1ba]"
              : unpublished
                ? "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]"
                : "bg-[#fff4df] text-[#8a5a00] dark:bg-[#3b3018] dark:text-[#f6d27e]";
            const submittedDate = item.submittedAt?.toDate?.();
            const dateLabel = submittedDate
              ? new Intl.DateTimeFormat("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(submittedDate)
              : "Submission date unavailable";

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#dce7e4] bg-white/70 p-5 shadow-sm dark:border-white/10 dark:bg-[#102127]/70"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#183037] dark:text-white">
                      {item.name || "Anonymous"}
                    </h3>
                    {item.role && (
                      <p className="mt-0.5 text-sm text-[#68797c] dark:text-white/55">
                        {item.role}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}
                  >
                    {published
                      ? "Published"
                      : unpublished
                        ? "Unpublished"
                        : "Pending review"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#52676a] dark:text-white/70">
                  {item.message}
                </p>
                <p className="mt-3 text-xs text-[#81908e] dark:text-white/40">
                  {dateLabel}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e5eeea] pt-4 dark:border-white/10">
                  {published ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onUnpublish(item)}
                      className="rounded-lg border border-[#e4b54a] bg-[#fff7e6] px-3 py-2 text-sm font-semibold text-[#8a5a00] transition hover:bg-[#ffefcc] disabled:opacity-50 dark:border-[#8c6925] dark:bg-[#3b2e13] dark:text-[#f6d27e] dark:hover:bg-[#493717]"
                    >
                      Unpublish
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPublish(item)}
                      className="rounded-lg bg-[#168e78] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
                    >
                      Publish on homepage
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete(item)}
                    className="rounded-lg border border-[#ef9a9a] bg-[#fff0f0] px-3 py-2 text-sm font-semibold text-[#b42318] transition hover:bg-[#ffe0e0] disabled:opacity-50 dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528]"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ActionFeedbackModal({ action, onClose }) {
  const isLoading = action.status === "loading";
  const isError = action.status === "error";
  const isConfirm = action.status === "confirm";
  const title =
    action.title ||
    (isLoading ? "Please wait" : isError ? "Action failed" : isConfirm ? "Confirm action" : "Done");

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-[#07191c]/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-feedback-title"
        aria-describedby="action-feedback-message"
        className="w-full max-w-md rounded-2xl border border-[#dce7e4] bg-white p-6 text-center shadow-2xl dark:border-white/10 dark:bg-[#102127] sm:p-7"
      >
        <div
          aria-hidden="true"
          className={`mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full ${
            isLoading
              ? "bg-[#eaf8f2] text-[#168e78] dark:bg-[#123a31] dark:text-[#5be0bf]"
              : isError
                ? "bg-[#fff2f0] text-[#b42318] dark:bg-[#3a2020] dark:text-[#ffaaa8]"
                : isConfirm && action.destructive
                  ? "bg-[#fff2f0] text-[#b42318] dark:bg-[#3a2020] dark:text-[#ffaaa8]"
                  : isConfirm
                    ? "bg-[#fff8e8] text-[#805a0c] dark:bg-[#3b3018] dark:text-[#f6dc9a]"
                : "bg-[#eaf8f2] text-[#168e78] dark:bg-[#123a31] dark:text-[#5be0bf]"
          }`}
        >
          {isLoading ? (
            <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-current/20 border-t-current motion-reduce:animate-none" />
          ) : isError || isConfirm ? (
            <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7">
              <path
                d="M12 8v5m0 3h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7">
              <path
                d="m5 12 4.5 4.5L19 7"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          )}
        </div>
        <h2
          id="action-feedback-title"
          className="text-xl font-semibold text-[#183037] dark:text-white"
        >
          {title}
        </h2>
        <p
          id="action-feedback-message"
          role={isError ? "alert" : "status"}
          aria-live={isError ? "assertive" : "polite"}
          className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#526e6b] dark:text-white/70"
        >
          {action.message}
        </p>
        {isConfirm ? (
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg border border-[#dce7e4] px-5 py-2 text-sm font-semibold text-[#526e6b] transition hover:bg-[#f3f8f6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/15 dark:text-white/80 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => action.onConfirm?.()}
              className={`min-h-11 rounded-lg px-5 py-2 text-sm font-semibold text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                action.destructive
                  ? "bg-[#b42318] hover:bg-[#912018] focus-visible:outline-[#b42318]"
                  : "bg-[#168e78] hover:bg-[#0f766e] focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
              }`}
            >
              {action.confirmLabel || "Continue"}
            </button>
          </div>
        ) : !isLoading && (
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="mt-6 min-h-11 rounded-lg bg-[#168e78] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
          >
            Close
          </button>
        )}
      </section>
    </div>
  );
}

function AdminNotificationBell({ notifications, onOpen }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const typeStyles = {
    feedback:
      "bg-[#fff4df] text-[#805a0c] dark:bg-[#3b3018] dark:text-[#f6dc9a]",
    contact:
      "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]",
    draft:
      "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]",
  };
  const typeLabels = {
    feedback: "Pending review",
    contact: "New request",
    draft: "Draft",
  };

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative self-end sm:self-auto">
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          notifications.length
            ? `${notifications.length} notifications needing attention`
            : "Notifications"
        }
        aria-expanded={open}
        aria-controls="admin-notification-list"
        onClick={() => setOpen((current) => !current)}
        className={`relative grid h-11 w-11 place-items-center rounded-xl border text-[#087f68] shadow-[0_6px_18px_rgba(16,185,129,0.18)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_9px_22px_rgba(16,185,129,0.26)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:text-[#5be0bf] dark:focus-visible:outline-[#5be0bf] ${
          open
            ? "border-[#168e78] bg-[#c9f8e9] dark:border-[#5be0bf] dark:bg-[#123a31]"
            : "border-[#37c9a1] bg-gradient-to-br from-[#f3fffb] via-[#dcfff2] to-[#b4f4de] dark:border-[#4ed8b6] dark:from-[#164338] dark:via-[#123a31] dark:to-[#0d2b27]"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className={`h-5 w-5 ${
            notifications.length > 0 && !open
              ? "admin-notification-bell-ring"
              : ""
          }`}
        >
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {notifications.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f04452] px-1 text-[10px] font-bold leading-none text-white shadow-[0_2px_8px_rgba(240,68,82,0.35)] ring-2 ring-white dark:ring-[#102127]"
          >
            {notifications.length > 99 ? "99+" : notifications.length}
          </span>
        )}
      </button>

      {open && (
        <section
          id="admin-notification-list"
          aria-labelledby="admin-notification-heading"
          className="absolute right-0 top-full z-[70] mt-3 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#dce7e4] bg-white shadow-xl dark:border-white/10 dark:bg-[#102127]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[#e5eeea] px-4 py-3 dark:border-white/10">
            <h2
              id="admin-notification-heading"
              className="font-semibold text-[#183037] dark:text-white"
            >
              Notifications
            </h2>
            <span className="text-xs text-[#65777a] dark:text-white/55">
              {notifications.length
                ? `${notifications.length} need attention`
                : "All caught up"}
            </span>
          </header>

          {notifications.length ? (
            <ul className="max-h-[min(70vh,28rem)] divide-y divide-[#e5eeea] overflow-y-auto dark:divide-white/10">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      buttonRef.current?.focus();
                      onOpen(notification);
                    }}
                    className="flex w-full min-w-0 items-center gap-3 px-3 py-3 text-left transition hover:bg-[#f3f8f6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#168e78] dark:hover:bg-white/[0.04] dark:focus-visible:outline-[#5be0bf] sm:px-4"
                  >
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${typeStyles[notification.type]}`}
                    >
                      {typeLabels[notification.type]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#183037] dark:text-white">
                        {notification.title}
                      </span>
                      <span className="mt-0.5 line-clamp-2 break-words text-xs leading-5 text-[#65777a] dark:text-white/55">
                        {notification.description}
                      </span>
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-4 w-4 shrink-0 text-[#168e78] dark:text-[#5be0bf]"
                    >
                      <path
                        d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-[#65777a] dark:text-white/55">
              Nothing needs your attention right now.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function AdminNotice({ tone = "info", children, onDismiss }) {
  const styles = {
    success:
      "border-[#9bdcc8] bg-[#eaf8f2] text-[#11654f] dark:border-[#2d705f] dark:bg-[#123a31] dark:text-[#a7eed9]",
    draft:
      "border-[#9fd4de] bg-[#edf8fa] text-[#17687a] dark:border-[#28616d] dark:bg-[#12343b] dark:text-[#9de3ec]",
    unpublished:
      "border-[#e8ca85] bg-[#fff8e8] text-[#805a0c] dark:border-[#80652e] dark:bg-[#3b3018] dark:text-[#f6dc9a]",
    info:
      "border-[#9bdcc8] bg-[#eaf8f2] text-[#11654f] dark:border-[#2d705f] dark:bg-[#123a31] dark:text-[#a7eed9]",
    error:
      "border-[#efb2ad] bg-[#fff2f0] text-[#9f3026] dark:border-[#783c39] dark:bg-[#3a2020] dark:text-[#ffb9b2]",
  };
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${styles[tone] || styles.info}`}
    >
      <span
        aria-hidden="true"
        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-current"
      />
      <p className="min-w-0 flex-1 font-medium">{children}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded px-1 text-lg leading-4 opacity-70 transition hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
        >
          &times;
        </button>
      )}
    </div>
  );
}

function ContentStatusBadge({ item }) {
  const status =
    item.status === "draft"
      ? item.published
        ? "draftPublished"
        : "draft"
      : item.published
        ? "published"
        : ["unpublished", "unsaved"].includes(item.status)
          ? item.status
          : "unpublished";
  const statuses = {
    published: {
      label: "Published",
      className:
        "bg-[#e6f7ef] text-[#14734f] dark:bg-[#153c30] dark:text-[#8de1ba]",
    },
    draft: {
      label: "Draft saved",
      className:
        "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]",
    },
    draftPublished: {
      label: "Draft saved · live published",
      className:
        "bg-[#e8f6f7] text-[#176b76] dark:bg-[#12383d] dark:text-[#89dce3]",
    },
    unpublished: {
      label: "Unpublished",
      className:
        "bg-[#fff4df] text-[#8a5a00] dark:bg-[#3b3018] dark:text-[#f6d27e]",
    },
    unsaved: {
      label: "Unsaved draft",
      className:
        "bg-[#eef2f1] text-[#596b67] dark:bg-white/10 dark:text-white/65",
    },
  };
  const currentStatus = statuses[status];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${currentStatus.className}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {currentStatus.label}
    </span>
  );
}

function TextField({
  label,
  value = "",
  onChange,
  multiline = false,
  rows = 5,
  type = "text",
  required = false,
  className = "",
  controlClassName = "",
  decoratedLabel = false,
}) {
  return (
    <label className={`group/field block min-w-0 ${className}`}>
      {decoratedLabel ? (
        <AdminFieldLabel required={required}>{label}</AdminFieldLabel>
      ) : (
        <span className="mb-1 block">{label}</span>
      )}
      {multiline ? (
        <textarea
          rows={rows}
          required={required}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full min-w-0 max-w-full rounded-lg border border-[#cbd9d5] bg-white px-3 py-2.5 text-[#122126] outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 dark:border-white/15 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf] dark:focus:ring-[#5be0bf]/20 ${controlClassName}`}
        />
      ) : (
        <input
          type={type}
          required={required}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full min-w-0 max-w-full rounded-lg border border-[#cbd9d5] bg-white px-3 py-2.5 text-[#122126] outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 dark:border-white/15 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf] dark:focus:ring-[#5be0bf]/20 ${controlClassName}`}
        />
      )}
    </label>
  );
}

function OrganizationField(props) {
  const {
    label,
    value = "",
    onChange,
    required = false,
    className = "",
    decoratedLabel = false,
    suggestionOptions = ORGANIZATION_SUGGESTIONS,
  } = props;
  const inputId = useId();
  const listId = useId();
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchValue = value.trim().toLocaleLowerCase();
  const suggestions = suggestionOptions.filter((organization) =>
    organization.toLocaleLowerCase().includes(searchValue),
  );
  const showSuggestions = open && suggestions.length > 0;

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const chooseOrganization = (organization) => {
    onChange(organization);
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current >= suggestions.length - 1 ? 0 : current + 1,
      );
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current <= 0 ? suggestions.length - 1 : current - 1,
      );
    } else if (
      event.key === "Enter" &&
      showSuggestions &&
      activeIndex >= 0
    ) {
      event.preventDefault();
      chooseOrganization(suggestions[activeIndex]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`group/field relative min-w-0 ${className}`}
      onBlur={(event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget)) {
          setOpen(false);
          setActiveIndex(-1);
        }
      }}
    >
      <label htmlFor={inputId} className="block">
        {decoratedLabel ? (
          <AdminFieldLabel required={required}>{label}</AdminFieldLabel>
        ) : (
          <span className="mb-1 block">
            {label}
            {required && (
              <span aria-hidden="true" className="ml-1 text-[#b42318]">
                *
              </span>
            )}
          </span>
        )}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-controls={showSuggestions ? listId : undefined}
          aria-activedescendant={
            showSuggestions && activeIndex >= 0
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          required={required}
          value={value || ""}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 max-w-full rounded-lg border border-[#cbd9d5] bg-white py-2.5 pl-3 pr-11 text-[#122126] outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 dark:border-white/15 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf] dark:focus:ring-[#5be0bf]/20"
        />
        <button
          type="button"
          aria-label={`${showSuggestions ? "Hide" : "Show"} ${label.toLowerCase()} suggestions`}
          aria-expanded={showSuggestions}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setOpen((current) => !current);
            setActiveIndex(-1);
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-[#71827d] transition hover:text-[#168e78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#168e78] dark:text-white/50 dark:hover:text-[#5be0bf] dark:focus-visible:outline-[#5be0bf]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className={`h-4 w-4 transition-transform duration-200 ${
              showSuggestions ? "rotate-180" : ""
            }`}
          >
            <path
              d="m5 7.5 5 5 5-5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.7"
            />
          </svg>
        </button>
      </div>
      {showSuggestions && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-[#cbded7] bg-white shadow-[0_16px_38px_rgba(16,54,48,0.18)] dark:border-white/15 dark:bg-[#102127] dark:shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
          <p className="border-b border-[#e4ece9] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#71827d] dark:border-white/10 dark:text-white/45">
            Suggested organizations
          </p>
          <div
            id={listId}
            role="listbox"
            aria-label="Organization suggestions"
            className="p-1.5"
          >
            {suggestions.map((organization, index) => {
              const isActive = activeIndex === index;
              const isSelected = value === organization;

              return (
                <div
                  key={organization}
                  id={`${listId}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => chooseOrganization(organization)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    isActive || isSelected
                      ? "bg-[#eaf7f2] text-[#126d5b] dark:bg-[#153932] dark:text-[#a7eed9]"
                      : "text-[#385257] hover:bg-[#f2f8f6] dark:text-white/80 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#d7f0e5] text-[#168e78] dark:bg-[#5be0bf]/10 dark:text-[#5be0bf]">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-4 w-4"
                    >
                      <path
                        d="M3.5 16.5h13M5 16.5V6.25L10 3.5l5 2.75V16.5M7.5 8h.01M10 8h.01M12.5 8h.01M7.5 11h.01M10 11h.01M12.5 11h.01"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1 font-medium">
                    {organization}
                  </span>
                  {isSelected && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-4 w-4 text-[#168e78] dark:text-[#5be0bf]"
                    >
                      <path
                        d="m4.5 10 3.5 3.5 7.5-7.5"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.8"
                      />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
          <p className="border-t border-[#e4ece9] px-3 py-2 text-[11px] text-[#71827d] dark:border-white/10 dark:text-white/45">
            Or type a different organization
          </p>
        </div>
      )}
    </div>
  );
}

function MediaField({
  label,
  asset,
  accept,
  objectFit = "cover",
  transparent = false,
  isPdf = false,
  isDocument = false,
  actionsBelow = false,
  busy,
  onUpload,
  onRemove,
}) {
  return (
    <div className="flex h-full min-w-0 flex-col">
      <span className="mb-2 block font-medium">{label}</span>
      <div
        className={`flex min-h-[7rem] min-w-0 flex-col items-stretch gap-3 rounded-xl border border-[#dce7e4] bg-[#f7fbfa] p-3 dark:border-white/10 dark:bg-[#0b1c22]/70 ${
          actionsBelow ? "" : "lg:flex-row lg:items-center lg:justify-between"
        }`}
      >
        <div
          className={`flex min-w-0 items-center gap-3 ${
            actionsBelow ? "w-full" : "w-full lg:w-auto lg:flex-1"
          }`}
        >
          {asset?.url && !isPdf && !isDocument && (
            <>
              <PortfolioImage
                url={asset.url}
                alt={label}
                objectFit={objectFit}
                transparent={transparent}
                className={`h-20 w-20 shrink-0 rounded-lg ${transparent ? "" : "ring-1 ring-[#cbd9d5] dark:ring-white/15"}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-[#667779] dark:text-white/55">
                  File name
                </p>
                <p
                  title={asset.name || "Profile photo"}
                  className="truncate text-sm font-medium text-[#122126] dark:text-white"
                >
                  {asset.name || "Profile photo"}
                </p>
              </div>
            </>
          )}
          {asset?.url && (isPdf || isDocument) && (
            <a
              href={asset.url}
              target="_blank"
              rel="noreferrer"
              title={`Open ${asset.name || "file"}`}
              className="flex min-w-0 flex-1 items-center gap-3 text-sm font-medium text-[#168e78] transition hover:text-[#0f766e] dark:text-[#5be0bf] dark:hover:text-[#a3f3df]"
            >
              <span
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[#e8f7f2] text-xs font-bold tracking-wide text-[#126d5b] dark:bg-[#123a34] dark:text-[#83e6ce]"
              >
                {isPdf ? "PDF" : "FILE"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium uppercase tracking-wide text-[#667779] dark:text-white/55">
                  File name · click to open
                </span>
                <span
                  className={`${actionsBelow ? "" : "line-clamp-2"} break-words underline`}
                >
                  {asset.name || "File"}
                </span>
              </span>
            </a>
          )}
          {!asset?.url && (
            <p className="text-sm text-[#667779] dark:text-white/60">
              No file uploaded yet.
            </p>
          )}
        </div>
        <div
          className={`flex w-full items-center gap-2 ${
            actionsBelow
              ? "justify-start"
              : "justify-end lg:w-auto lg:shrink-0"
          }`}
        >
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-4 py-2 font-medium text-[#126d5b] transition hover:bg-[#d7f0e7] focus-within:ring-2 focus-within:ring-[#22a98a]/30 dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f] dark:focus-within:ring-[#5be0bf]/30">
            {asset ? "Replace" : "Upload"}
            <input
              type="file"
              accept={accept}
              className="sr-only"
              disabled={busy}
              onChange={onUpload}
            />
          </label>
          {asset && (
            <button
              type="button"
              disabled={busy}
              onClick={onRemove}
              className="inline-flex items-center rounded-lg border border-[#ef9a9a] bg-[#fff0f0] px-3 py-2 text-sm font-medium text-[#b42318] transition hover:bg-[#ffe0e0] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b42318] dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528] dark:focus-visible:outline-[#ffaaa8]"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AboutPhotoField({
  images,
  maximumImages,
  busy,
  onUpload,
  onRemove,
  onMove,
}) {
  const atLimit = images.length >= maximumImages;

  return (
    <div className="rounded-2xl border border-[#cfe4dc] bg-gradient-to-br from-white via-white to-[#f2faf6] p-4 dark:border-white/10 dark:from-[#102127] dark:via-[#102127] dark:to-[#12352f] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
            Visual story
          </p>
          <h3 className="mt-1 font-semibold">About photos</h3>
          <p className="mt-1 text-sm text-[#65777a] dark:text-white/60">
            Add up to {maximumImages} photos. JPG, PNG, or WEBP, up to{" "}
            {MAX_ABOUT_PHOTO_FILE_SIZE_MB} MB each.
            Use Earlier or Later to change their order.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full border border-[#dce7e4] bg-white/80 px-3 py-1 text-xs font-semibold tabular-nums text-[#526c63] dark:border-white/10 dark:bg-white/5 dark:text-white/65">
            {images.length} / {maximumImages}
          </span>
          <label className={`inline-flex items-center rounded-xl border px-4 py-2 text-sm font-semibold transition focus-within:ring-2 focus-within:ring-[#22a98a]/30 ${
            atLimit || busy
              ? "cursor-not-allowed border-[#dce7e4] bg-[#f3f7f5] text-[#82938b] dark:border-white/10 dark:bg-white/5 dark:text-white/40"
              : "cursor-pointer border-[#45b69a] bg-[#e8f7f2] text-[#126d5b] shadow-sm hover:-translate-y-0.5 hover:bg-[#d7f0e7] hover:shadow-md dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f] motion-reduce:transform-none"
          }`}>
          {atLimit ? "Photo limit reached" : "Add photos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={busy || atLimit}
            onChange={(event) => onUpload(event, null)}
          />
        </label>
        </div>
      </div>
      {images.length > 0 ? (
        <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2">
          {images.map((image, index) => (
            <div
              key={image.publicId}
              className="group/photo w-60 flex-none snap-start overflow-hidden rounded-2xl border border-[#dce7e4] bg-white p-2 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#21b995]/50 hover:shadow-lg dark:border-white/10 dark:bg-[#0b1c22]/70 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <PortfolioImage
                url={image.url}
                alt={`Graduation photo ${index + 1}`}
                objectFit="contain"
                className="aspect-[4/5] w-full rounded-xl bg-[#e7efec] dark:bg-[#0b1c22]"
              />
              <p
                className="mt-3 truncate px-1 text-xs font-semibold text-[#365054] dark:text-white/75"
                title={image.name || `Graduation photo ${index + 1}`}
              >
                {image.name || `Graduation photo ${index + 1}`}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eeeb] px-1 pb-2 text-xs dark:border-white/10">
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => onMove(index, -1)}
                  aria-label={`Move photo ${index + 1} earlier`}
                  className="text-[#168e78] transition hover:text-[#0f766e] disabled:opacity-40 dark:text-[#5be0bf] dark:hover:text-[#a3f3df]"
                >
                  Earlier
                </button>
                <button
                  type="button"
                  disabled={busy || index === images.length - 1}
                  onClick={() => onMove(index, 1)}
                  aria-label={`Move photo ${index + 1} later`}
                  className="text-[#168e78] transition hover:text-[#0f766e] disabled:opacity-40 dark:text-[#5be0bf] dark:hover:text-[#a3f3df]"
                >
                  Later
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 px-1 pt-2">
                <label className="cursor-pointer text-xs font-medium text-[#168e78] transition hover:text-[#0f766e] dark:text-[#5be0bf] dark:hover:text-[#a3f3df]">
                  Replace
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={busy}
                    onChange={(event) => onUpload(event, index)}
                  />
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemove(image)}
                  className="text-xs font-medium text-red-600 transition hover:text-red-700 disabled:opacity-50 dark:text-[#ffaaa8] dark:hover:text-red-300"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-5 rounded-2xl border border-dashed border-[#cbd9d5] bg-white/60 px-4 py-8 text-center text-sm text-[#65777a] dark:border-white/15 dark:bg-white/[0.03] dark:text-white/50">
          No photos yet. Add a few to make your About page feel more personal.
        </p>
      )}
    </div>
  );
}

function ContentItemsManager({
  section,
  items,
  newItemId,
  busy,
  onChange,
  onUpload,
  onReplaceImage,
  onRemoveImage,
  onRemoveLogo,
  onRemoveDocument,
  onMoveImage,
  onToggleHomepage,
  onReorderHomepage,
  onSave,
  onPublish,
  onUnpublish,
  onDelete,
}) {
  const [editingId, setEditingId] = useState(null);
  const cardListRef = useRef(null);
  const editorRef = useRef(null);
  const editingItem = items.find((item) => item.id === editingId);
  const supportsHomepageSelection = ["projects", "achievements"].includes(
    section,
  );
  const maximumHomepageItems = section === "achievements" ? 6 : 3;
  const publishedItems = supportsHomepageSelection
    ? items.filter((item) => item.published)
    : [];
  const selectedHomepageItems = getHomepageSelection(
    publishedItems,
    maximumHomepageItems,
  );
  const selectedHomepageIds = new Set(
    selectedHomepageItems.map((item) => item.id),
  );

  useEffect(() => {
    if (!newItemId) return;
    setEditingId(newItemId);
    cardListRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [newItemId]);

  useEffect(() => {
    if (!editingId) return;
    editorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [editingId]);

  const summaryFor = (item) => {
    if (section === "experience") {
      return [item.organization, item.date].filter(Boolean).join(" · ");
    }
    if (section === "projects") {
      return Array.isArray(item.technologies)
        ? item.technologies.slice(0, 3).join(", ")
        : "";
    }
    if (section === "achievements" || section === "workAchievements") {
      return [item.organization, item.date].filter(Boolean).join(" · ");
    }
    return item.organization || "Work lesson";
  };

  const previewFor = (item) =>
    section === "experience" ? item.organizationLogo : item.images?.[0];

  return (
    <div className="space-y-4">
      {supportsHomepageSelection && (
        <p className="text-sm text-[#65777a] dark:text-white/60">
          Choose up to {maximumHomepageItems} published{" "}
          {section === "projects"
            ? "projects"
            : "training and certification entries"}{" "}
          to show on your homepage.{" "}
          <span className="font-semibold text-[#126d5b] dark:text-[#83e6ce]">
            {selectedHomepageIds.size}/{maximumHomepageItems} selected
          </span>
        </p>
      )}
      <div
        ref={cardListRef}
        role="list"
        aria-label={`${section} items`}
        className="grid auto-cols-[80%] grid-flow-col gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:auto-cols-[48%] lg:auto-cols-[31%] xl:auto-cols-[18.5%]"
      >
        {items.map((item) => {
          const preview = previewFor(item);
          const summary = summaryFor(item);
          const homepagePosition = selectedHomepageItems.findIndex(
            (selectedItem) => selectedItem.id === item.id,
          );
          const itemLabel =
            section === "experience"
              ? "ROLE"
              : section === "projects"
                ? "PROJECT"
                : section === "achievements"
                  ? "TRAINING"
                  : section === "workAchievements"
                    ? "ACHIEVEMENT"
                  : "LESSON";

          return (
            <article
              key={item.id}
              role="listitem"
              className={`flex min-h-56 snap-start flex-col justify-between rounded-xl border p-3 shadow-sm transition ${
                editingId === item.id
                  ? "border-[#168e78] bg-[#eaf8f2] ring-2 ring-[#168e78]/20 dark:border-[#5be0bf] dark:bg-[#123a31] dark:ring-[#5be0bf]/20"
                  : "border-[#dce7e4] bg-white/80 dark:border-white/10 dark:bg-[#102127]/80"
              }`}
            >
              <div>
                <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-lg bg-[#e8f6f2] dark:bg-[#123a31]">
                  {preview?.url ? (
                    <PortfolioImage
                      url={preview.url}
                      alt={`${item.title || itemLabel} preview`}
                      objectFit={section === "experience" ? "contain" : "cover"}
                      transparent={section === "experience"}
                      className="h-full w-full"
                    />
                  ) : (
                    <span className="text-xs font-bold tracking-wider text-[#126d5b] dark:text-[#a7eed9]">
                      {itemLabel}
                    </span>
                  )}
                </div>
                <ContentStatusBadge item={item} />
                <h3 className="mt-2 line-clamp-2 min-h-12 break-words font-semibold text-[#183037] dark:text-white">
                  {item.title || `New ${itemLabel.toLowerCase()}`}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#65777a] dark:text-white/60">
                  {summary || "Add details to this item"}
                </p>
                {supportsHomepageSelection && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#526e6b] dark:text-white/70">
                      <input
                        type="checkbox"
                        checked={selectedHomepageIds.has(item.id)}
                        disabled={busy || !item.published}
                        onChange={(event) =>
                          onToggleHomepage(item.id, event.target.checked)
                        }
                        className="h-4 w-4 accent-[#168e78]"
                      />
                      See on homepage
                    </label>
                    {selectedHomepageIds.has(item.id) && (
                      <label className="flex items-center gap-1.5 text-xs font-medium text-[#526e6b] dark:text-white/70">
                        <span>Position</span>
                        <select
                          aria-label={`Homepage position for ${item.title || itemLabel}`}
                          value={homepagePosition + 1}
                          disabled={busy}
                          onChange={(event) =>
                            onReorderHomepage(
                              item.id,
                              Number(event.target.value),
                            )
                          }
                          className="rounded-md border border-[#cbd9d5] bg-white px-2 py-1 text-xs text-[#183037] dark:border-white/15 dark:bg-[#102127] dark:text-white"
                        >
                          {selectedHomepageItems.map((_, index) => (
                            <option key={index + 1} value={index + 1}>
                              #{index + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={editingId === item.id}
                  onClick={() =>
                    setEditingId((current) =>
                      current === item.id ? null : item.id,
                    )
                  }
                  className="rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-3 py-1.5 text-xs font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]"
                >
                  {editingId === item.id ? "Editing" : "Edit"}
                </button>
                {!item.published && item.status !== "unsaved" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onPublish(item)}
                    className="rounded-lg bg-[#168e78] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
                  >
                    {item.status === "unpublished" ? "Republish" : "Publish"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {editingItem && (
        <div ref={editorRef} className="scroll-mt-6">
          <ItemEditor
            section={section}
            item={editingItem}
            busy={busy}
            onChange={(key, value) => onChange(editingItem.id, key, value)}
            onUpload={(event, field, imageIndex) =>
              onUpload(event, editingItem.id, field, imageIndex)
            }
            onReplaceImage={(event, imageIndex) =>
              onReplaceImage(event, editingItem.id, imageIndex)
            }
            onRemoveImage={(asset) => onRemoveImage(editingItem, asset)}
            onRemoveLogo={(asset) => onRemoveLogo(editingItem, asset)}
            onRemoveDocument={(asset) => onRemoveDocument(editingItem, asset)}
            onMoveImage={(index, direction) =>
              onMoveImage(editingItem, index, direction)
            }
            onSave={() => onSave(editingItem)}
            onPublish={() => onPublish(editingItem)}
            onUnpublish={() => onUnpublish(editingItem)}
            onDelete={() => onDelete(editingItem)}
          />
        </div>
      )}
    </div>
  );
}

function ItemEditor({
  section,
  item,
  busy,
  onChange,
  onUpload,
  onReplaceImage,
  onRemoveImage,
  onRemoveLogo,
  onRemoveDocument,
  onMoveImage,
  onSave,
  onPublish,
  onUnpublish,
  onDelete,
}) {
  const isProject = section === "projects";
  const isExperience = section === "experience";
  const isMemory = section === "memories";
  const isLesson = section === "lessons";
  const isWorkAchievement = section === "workAchievements";
  const isTraining = section === "achievements";
  const achievementMonth =
    isTraining || isWorkAchievement ? parseAchievementMonth(item.date) : "";
  const legacyAchievementDate =
    (isTraining || isWorkAchievement) && item.date && !achievementMonth
      ? item.date
      : "";
  const memoryMonth = isMemory ? parseAchievementMonth(item.date) : "";
  const legacyMemoryDate = isMemory && item.date && !memoryMonth ? item.date : "";
  const isCurrentExperience = item.isCurrent ?? !item.endDate;
  const images = item.images || [];
  const maximumImages = isMemory ? MAX_MEMORY_IMAGES : 4;
  const itemType = isProject
    ? "project"
    : isExperience
      ? "experience"
      : isMemory
        ? "memory album"
        : isLesson
          ? "lesson"
          : isWorkAchievement
            ? "work achievement"
          : "certificate";

  return (
    <article className="min-w-0 space-y-5 rounded-2xl border border-[#dce7e4] bg-white/70 p-5 shadow-sm dark:border-white/10 dark:bg-[#102127]/70">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3ece8] pb-4 dark:border-white/10">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
            {isTraining ? "Training & certificate" : `${itemType} editor`}
          </p>
          <h3 className="mt-1 break-words text-lg font-semibold text-[#183037] dark:text-white">
            {item.title || `New ${itemType}`}
          </h3>
        </div>
        <ContentStatusBadge item={item} />
      </div>
      {isTraining ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <div className="min-w-0 space-y-4">
            <TextField
              label="Title"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <RichTextEditor
              label="Description"
              value={item.description}
              onChange={(value) => onChange("description", value)}
            />
          </div>
          <aside className="min-w-0 space-y-4 rounded-2xl border border-[#dce9e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
            <div>
              <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
                Certificate details
              </h4>
              <p className="mt-1 text-xs leading-5 text-[#71827d] dark:text-white/50">
                Issuer, date, and supporting images
              </p>
            </div>
            <div className="space-y-1.5">
              <MonthPicker
                label="Month and year"
                value={achievementMonth}
                onChange={(value) =>
                  onChange("date", formatAchievementMonth(value))
                }
                clearLabel="Clear date"
              />
              {legacyAchievementDate && (
                <p className="text-[11px] leading-4 text-[#8a6a2a] dark:text-[#f1cf82]">
                  Saved value: {legacyAchievementDate}. Pick a month to update it.
                </p>
              )}
            </div>
            <OrganizationField
              label="Organization"
              value={item.organization}
              onChange={(value) => onChange("organization", value)}
              suggestionOptions={TRAINING_ORGANIZATION_SUGGESTIONS}
              decoratedLabel
            />
            <ItemImagesEditor
              images={images}
              itemTitle={item.title}
              itemType={itemType}
              maximumImages={maximumImages}
              compact
              busy={busy}
              onUpload={onUpload}
              onMoveImage={onMoveImage}
              onRemoveImage={onRemoveImage}
              onReplaceImage={onReplaceImage}
            />
          </aside>
        </div>
      ) : isWorkAchievement ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <div className="min-w-0 space-y-4">
            <TextField
              label="Title"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <RichTextEditor
              label="Description"
              value={item.description}
              onChange={(value) => onChange("description", value)}
            />
          </div>
          <aside className="min-w-0 space-y-4 rounded-2xl border border-[#dce9e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
            <div>
              <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
                Achievement details
              </h4>
              <p className="mt-1 text-xs leading-5 text-[#71827d] dark:text-white/50">
                Month, organization, and supporting document
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <MonthPicker
                  label="Month and year"
                  value={achievementMonth}
                  onChange={(value) =>
                    onChange("date", formatAchievementMonth(value))
                  }
                  clearLabel="Clear date"
                />
                {legacyAchievementDate && (
                  <p className="text-[11px] leading-4 text-[#8a6a2a] dark:text-[#f1cf82]">
                    Saved value: {legacyAchievementDate}. Pick a month to update it.
                  </p>
                )}
              </div>
              <OrganizationField
                label="Organization"
                value={item.organization}
                onChange={(value) => onChange("organization", value)}
                decoratedLabel
              />
            </div>
            <div className="space-y-2">
              <MediaField
                label="Achievement document (PDF, DOC, or DOCX; 5 MB max)"
                asset={item.document}
                accept={certificateFileAccept}
                isDocument
                actionsBelow
                busy={busy}
                onUpload={(event) => onUpload(event, "document", null)}
                onRemove={() =>
                  item.document && onRemoveDocument(item.document)
                }
              />
              <p className="text-xs leading-5 text-[#71827d] dark:text-white/50">
                Publish this entry to show its document on the Work Achievements
                page. Removed or replaced files remain in Cloudinary.
              </p>
            </div>
          </aside>
        </div>
      ) : isProject ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <div className="min-w-0 space-y-4">
            <TextField
              label="Title"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <RichTextEditor
              label="Description"
              value={item.description}
              onChange={(value) => onChange("description", value)}
            />
          </div>
          <aside className="min-w-0 space-y-4 rounded-2xl border border-[#dce9e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
            <div>
              <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
                Project details
              </h4>
              <p className="mt-1 text-xs leading-5 text-[#71827d] dark:text-white/50">
                Links, technology stack, and project images
              </p>
            </div>
            <TextField
              label="Live project URL"
              type="url"
              value={item.liveUrl}
              onChange={(value) => onChange("liveUrl", value)}
              decoratedLabel
            />
            <TextField
              label="Source code URL"
              type="url"
              value={item.sourceUrl}
              onChange={(value) => onChange("sourceUrl", value)}
              decoratedLabel
            />
            <TextField
              label="Technologies (comma separated)"
              value={(item.technologies || []).join(", ")}
              onChange={(value) =>
                onChange(
                  "technologies",
                  value.split(",").map((technology) => technology.trim()).filter(Boolean),
                )
              }
              decoratedLabel
            />
            <ItemImagesEditor
              images={images}
              itemTitle={item.title}
              itemType={itemType}
              maximumImages={maximumImages}
              compact
              busy={busy}
              onUpload={onUpload}
              onMoveImage={onMoveImage}
              onRemoveImage={onRemoveImage}
              onReplaceImage={onReplaceImage}
            />
          </aside>
        </div>
      ) : isExperience ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <div className="min-w-0 space-y-4">
            <TextField
              label="Role"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <RichTextEditor
              label="Description"
              value={item.description}
              onChange={(value) => onChange("description", value)}
            />
          </div>
          <aside className="min-w-0 space-y-4 rounded-2xl border border-[#dce9e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
            <div>
              <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
                Experience details
              </h4>
              <p className="mt-1 text-xs leading-5 text-[#71827d] dark:text-white/50">
                Dates, organization, and company logo
              </p>
            </div>
            <MonthPicker
              label="Start date"
              required
              value={item.startDate}
              onChange={(value) => {
                onChange("datePrecision", "month");
                onChange("startDate", value);
              }}
            />
            {isCurrentExperience ? (
              <div>
                <span className="mb-1 block text-sm font-medium">End date</span>
                <p className="rounded-lg border border-[#cbd9d5] bg-[#f2faf7] px-3 py-2.5 font-medium text-[#126d5b] dark:border-white/15 dark:bg-[#0b1c22] dark:text-[#83e6ce]">
                  Present
                </p>
              </div>
            ) : (
              <MonthPicker
                label="End date"
                required
                value={item.endDate}
                onChange={(value) => {
                  onChange("datePrecision", "month");
                  onChange("endDate", value);
                }}
              />
            )}
            <label className="flex items-center gap-2 text-sm text-[#526e6b] dark:text-white/70">
              <input
                type="checkbox"
                checked={isCurrentExperience}
                disabled={busy}
                onChange={(event) => {
                  const isCurrent = event.target.checked;
                  onChange("isCurrent", isCurrent);
                  if (isCurrent) onChange("endDate", "");
                }}
                className="h-4 w-4 accent-[#168e78]"
              />
              I currently work here
            </label>
            <OrganizationField
              label="Organization"
              value={item.organization}
              onChange={(value) => onChange("organization", value)}
              decoratedLabel
            />
            <p className="text-xs leading-5 text-[#71827d] dark:text-white/50">
              Select “I currently work here” to show Present as the end date.
              Multiple experiences can be current at the same time.
            </p>
            {item.date && !item.startDate && (
              <p className="text-xs leading-5 text-[#805a0c] dark:text-[#f6dc9a]">
                Existing period: {item.date}. Select a start date to replace it
                with the new date fields.
              </p>
            )}
            <MediaField
              label="Company logo (JPG, PNG, or WEBP; 5 MB max)"
              asset={item.organizationLogo}
              accept="image/jpeg,image/png,image/webp"
              objectFit="contain"
              transparent
              actionsBelow
              busy={busy}
              onUpload={(event) => onUpload(event, "organizationLogo", null)}
              onRemove={() =>
                item.organizationLogo && onRemoveLogo(item.organizationLogo)
              }
            />
          </aside>
        </div>
      ) : isMemory ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <div className="min-w-0 space-y-4">
            <TextField
              label="Title"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <RichTextEditor
              label="Description"
              value={item.description}
              onChange={(value) => onChange("description", value)}
            />
          </div>
          <aside className="min-w-0 space-y-4 rounded-2xl border border-[#dce9e4] bg-[#f7fbfa] p-4 dark:border-white/10 dark:bg-[#0b1c22]/70">
            <div>
              <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
                Album details
              </h4>
              <p className="mt-1 text-xs leading-5 text-[#71827d] dark:text-white/50">
                Add the month, year, and company for these memories
              </p>
            </div>
            <div className="space-y-1.5">
              <MonthPicker
                label="Month and year"
                value={memoryMonth}
                onChange={(value) =>
                  onChange("date", formatAchievementMonth(value))
                }
                clearLabel="Clear date"
              />
              {legacyMemoryDate && (
                <p className="text-[11px] leading-4 text-[#8a6a2a] dark:text-[#f1cf82]">
                  Saved value: {legacyMemoryDate}. Pick a month to update it.
                </p>
              )}
            </div>
            <OrganizationField
              label="Company"
              required
              value={item.organization}
              onChange={(value) => onChange("organization", value)}
              decoratedLabel
            />
            <p className="rounded-xl border border-[#dce7e4] bg-white px-3 py-2.5 text-xs leading-5 text-[#71827d] dark:border-white/10 dark:bg-[#102127] dark:text-white/50">
              Add photos in the gallery below. You can reorder or replace them
              at any time.
            </p>
          </aside>
        </div>
      ) : isLesson ? (
        <div className="min-w-0 space-y-4">
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="Title"
              required
              value={item.title}
              onChange={(value) => onChange("title", value)}
              decoratedLabel
            />
            <OrganizationField
              label="Organization"
              value={item.organization}
              onChange={(value) => onChange("organization", value)}
              decoratedLabel
            />
          </div>
          <RichTextEditor
            label="Description"
            value={item.description}
            onChange={(value) => onChange("description", value)}
          />
        </div>
      ) : (
        <>
          <TextField
            label="Title"
            required
            value={item.title}
            onChange={(value) => onChange("title", value)}
          />
          <RichTextEditor
            label="Description"
            value={item.description}
            onChange={(value) => onChange("description", value)}
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            {!isLesson && (
              <TextField
                label="Date / year"
                value={item.date}
                onChange={(value) => onChange("date", value)}
              />
            )}
            <TextField
              label={isMemory ? "Company" : "Organization"}
              required={isMemory}
              value={item.organization}
              onChange={(value) => onChange("organization", value)}
            />
          </div>
        </>
      )}

      {!isTraining && !isProject && !isExperience && !isLesson && (!isWorkAchievement || images.length > 0) && (
        <ItemImagesEditor
          images={images}
          itemTitle={item.title}
          itemType={itemType}
          maximumImages={maximumImages}
          compact={false}
          isMemory={isMemory}
          busy={busy}
          onUpload={onUpload}
          onMoveImage={onMoveImage}
          onRemoveImage={onRemoveImage}
          onReplaceImage={onReplaceImage}
        />
      )}

      <div className="flex flex-wrap gap-2 border-t border-[#dce7e4] pt-4 dark:border-white/10">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-3 py-2 text-sm font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] disabled:opacity-50 dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]"
        >
          Save draft
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onPublish}
          className="rounded-lg bg-[#168e78] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-50 dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
        >
          Publish
        </button>
        {item.published && (
          <button
            type="button"
            disabled={busy}
            onClick={onUnpublish}
            className="rounded-lg border border-[#e4b54a] bg-[#fff7e6] px-3 py-2 text-sm font-semibold text-[#8a5a00] transition hover:bg-[#ffefcc] disabled:opacity-50 dark:border-[#8c6925] dark:bg-[#3b2e13] dark:text-[#f6d27e] dark:hover:bg-[#493717]"
          >
            Unpublish
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="ml-auto rounded-lg border border-[#ef9a9a] bg-[#fff0f0] px-3 py-2 text-sm font-semibold text-[#b42318] transition hover:bg-[#ffe0e0] disabled:opacity-50 dark:border-[#78383b] dark:bg-[#3b1e20] dark:text-[#ffaaa8] dark:hover:bg-[#4a2528]"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

function ItemImagesEditor({
  images,
  itemTitle,
  itemType,
  maximumImages,
  compact,
  isMemory = false,
  busy,
  onUpload,
  onMoveImage,
  onRemoveImage,
  onReplaceImage,
}) {
  const imageLimitReached = images.length >= maximumImages;

  return (
    <section className="min-w-0 rounded-xl border border-[#dce7e4] bg-white p-3.5 dark:border-white/10 dark:bg-[#102127]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-[#183037] dark:text-white">
            Images
          </h4>
          <p className="mt-1 text-[11px] leading-5 text-[#71827d] dark:text-white/50">
            {images.length} of {maximumImages} · JPG, PNG, or WEBP · 5 MB max each
          </p>
        </div>
        <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-lg border border-[#45b69a] bg-[#e8f7f2] px-3 py-2 text-sm font-semibold text-[#126d5b] transition hover:bg-[#d7f0e7] dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]">
          {imageLimitReached ? "Limit reached" : "Add images"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={busy || imageLimitReached}
            onChange={(event) => onUpload(event, "images", null)}
          />
        </label>
      </div>
      {images.length > 0 && (
        <div
          className={`mt-3 grid gap-2.5 ${
            compact
              ? "grid-cols-2"
              : isMemory
                ? "grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {images.map((image, index) => (
            <div
              key={image.publicId}
              className="min-w-0 space-y-2 rounded-lg border border-[#e2ece8] bg-[#f7fbfa] p-2 dark:border-white/10 dark:bg-[#0b1c22]"
            >
              <PortfolioImage
                url={image.url}
                alt={`${itemTitle || itemType} image ${index + 1}`}
                className={`${isMemory ? "h-36 sm:h-40" : "h-24 sm:h-28"} w-full rounded-md`}
              />
              <p className="truncate text-[11px] text-[#526c63] dark:text-white/65">
                {image.name}
              </p>
              <div className="flex justify-between gap-1 text-[10px] sm:text-xs">
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => onMoveImage(index, -1)}
                  aria-label={`Move ${image.name || `image ${index + 1}`} earlier`}
                  className="text-[#168e78] transition hover:text-[#0f766e] disabled:opacity-40 dark:text-[#5be0bf] dark:hover:text-[#a3f3df]"
                >
                  Earlier
                </button>
                <button
                  type="button"
                  disabled={busy || index === images.length - 1}
                  onClick={() => onMoveImage(index, 1)}
                  aria-label={`Move ${image.name || `image ${index + 1}`} later`}
                  className="text-[#168e78] transition hover:text-[#0f766e] disabled:opacity-40 dark:text-[#5be0bf] dark:hover:text-[#a3f3df]"
                >
                  Later
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemoveImage(image)}
                  aria-label={`Remove ${image.name || `image ${index + 1}`}`}
                  className="text-red-600 transition hover:text-red-700 disabled:opacity-40 dark:text-red-400"
                >
                  Remove
                </button>
              </div>
              <label className="inline-flex min-h-8 cursor-pointer items-center rounded-md border border-[#45b69a] bg-[#e8f7f2] px-2 py-1 text-xs font-medium text-[#126d5b] transition hover:bg-[#d7f0e7] dark:border-[#327d70] dark:bg-[#123a34] dark:text-[#83e6ce] dark:hover:bg-[#18483f]">
                Replace
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => onReplaceImage(event, index)}
                />
              </label>
            </div>
          ))}
        </div>
      )}
      {isMemory && (
        <p className="mt-3 text-xs leading-5 text-[#667779] dark:text-white/60">
          Removed or replaced files remain in Cloudinary until deleted there.
        </p>
      )}
    </section>
  );
}
