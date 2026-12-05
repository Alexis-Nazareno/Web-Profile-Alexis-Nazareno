"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SkeletonBlock } from "./PortfolioSkeleton";
import { usePortfolio } from "./PortfolioProvider";
import usePublishedFeedback from "./usePublishedFeedback";
import usePublishedWork from "./usePublishedWork";
import {
  buildPublicSearchIndex,
  searchPublicSite,
} from "../../lib/siteSearch.mjs";
import { isHighlightActive } from "../../lib/highlightSchedule.mjs";

function SearchIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
    >
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path strokeLinecap="round" d="m16 16 4.5 4.5" />
    </svg>
  );
}

function CompassIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path
        d="m15.8 8.2-2.7 5-5 2.8 2.7-5z"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
    >
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ResultsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading searchable site content"
      aria-busy="true"
      className="space-y-3"
    >
      <span className="sr-only">Loading published site content...</span>
      <div aria-hidden="true" className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[#dce7e4] bg-white p-4 dark:border-white/10 dark:bg-[#102127] sm:p-5"
          >
            <SkeletonBlock className="h-4 w-28 rounded-full" />
            <SkeletonBlock className="mt-3 h-5 w-3/5" />
            <SkeletonBlock className="mt-3 h-3 w-full" />
            <SkeletonBlock className="mt-2 h-3 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SiteSearchPanel({ onClose }) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [scheduleNow, setScheduleNow] = useState(0);
  const {
    home,
    about,
    contact,
    projects,
    experience,
    achievements,
    workAchievements,
    highlights,
    error: portfolioError,
    loading: portfolioLoading,
  } = usePortfolio();
  const memories = usePublishedWork("publicMemories");
  const lessons = usePublishedWork("publicLessons");
  const feedback = usePublishedFeedback();

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    const previousBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    if (dialog && !dialog.open) dialog.showModal();
    inputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      document.body.style.paddingRight = previousBodyPaddingRight;
    };
  }, []);

  useEffect(() => {
    const updateTime = () => setScheduleNow(Date.now());
    updateTime();
    const intervalId = window.setInterval(updateTime, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const visibleHighlights = useMemo(
    () => highlights.filter((item) => isHighlightActive(item, scheduleNow)),
    [highlights, scheduleNow],
  );
  const index = useMemo(
    () =>
      buildPublicSearchIndex({
        home,
        about,
        contact,
        projects,
        experience,
        achievements,
        workAchievements,
        highlights: visibleHighlights,
        memories: memories.items,
        lessons: lessons.items,
        feedback: feedback.items,
      }),
    [
      home,
      about,
      contact,
      projects,
      experience,
      achievements,
      workAchievements,
      visibleHighlights,
      memories.items,
      lessons.items,
      feedback.items,
    ],
  );
  const results = useMemo(
    () => searchPublicSite(index, query),
    [index, query],
  );
  const loading =
    portfolioLoading || memories.loading || lessons.loading || feedback.loading;
  const loadErrors = [
    portfolioError,
    memories.error,
    lessons.error,
    feedback.error?.message,
  ].filter(Boolean);

  const closePanel = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    } else {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="site-search-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) closePanel();
      }}
      className="site-search-dialog fixed inset-0 m-0 grid h-dvh w-full max-w-none place-items-center overflow-hidden bg-transparent p-3 text-[#183037] backdrop:bg-[#041116]/75 dark:text-white sm:p-6"
    >
      <section className="site-search-panel relative mx-auto flex h-[min(36rem,calc(100dvh-1.5rem))] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#b8e8d7] bg-gradient-to-br from-[#f7fffc] via-white to-[#edf8f3] shadow-[0_24px_80px_rgba(0,0,0,0.35)] dark:border-[#2d705f] dark:from-[#123a31] dark:via-[#102127] dark:to-[#0d2024] sm:h-[min(38rem,calc(100dvh-3rem))]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4ed8b6] via-[#a5e5ce] to-transparent"
        />
        <div className="shrink-0 border-b border-[#dce7e4] p-5 dark:border-white/10 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#168e78] dark:text-[#5be0bf]">
                Public portfolio
              </p>
              <h2
                id="site-search-title"
                className="mt-2 text-2xl font-semibold tracking-tight text-[#122126] dark:text-white sm:text-3xl"
              >
                Search the site
              </h2>
            </div>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close site search"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#cbded7] bg-white text-[#48635f] transition hover:border-[#168e78] hover:text-[#168e78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/15 dark:bg-white/5 dark:text-white/70 dark:hover:border-[#5be0bf] dark:hover:text-[#5be0bf] dark:focus-visible:outline-[#5be0bf]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  d="m6 6 12 12M18 6 6 18"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#65777a] dark:text-white/60">
            Find published profile details, projects, training, experience,
            memories, lessons, events, and feedback.
          </p>
          <form
            role="search"
            autoComplete="off"
            onSubmit={(event) => event.preventDefault()}
            className="mt-5 flex flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="site-search-input" className="sr-only">
              Search public portfolio content
            </label>
            <div className="site-search-field relative min-h-12 min-w-0 flex-1">
              <SearchIcon
                key={query}
                className={`site-search-icon pointer-events-none absolute left-3.5 top-0 bottom-0 z-10 my-auto h-4 w-4 text-[#168e78] dark:text-[#5be0bf] ${
                  query ? "site-search-icon-searching" : ""
                }`}
              />
              <input
                ref={inputRef}
                id="site-search-input"
                type="text"
                inputMode="search"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a skill, project, organization, or topic..."
                className="site-search-input h-12 w-full min-w-0 rounded-xl border border-transparent bg-white pl-10 pr-11 text-sm text-[#183037] shadow-none outline-none placeholder:text-[#8b9b95] dark:bg-[#091b20] dark:text-white dark:placeholder:text-white/40"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#71827d] transition hover:bg-[#edf5f1] hover:text-[#168e78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#168e78] dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-[#83e8cc] dark:focus-visible:outline-[#5be0bf]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4 w-4"
                  >
                    <path
                      d="m7 7 10 10M17 7 7 17"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
            </div>
            <button
              type="submit"
              className="site-search-submit group relative inline-flex min-h-12 items-center justify-center overflow-hidden rounded-xl bg-[#168e78] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:focus-visible:outline-[#5be0bf]"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                Search
              </span>
            </button>
          </form>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] leading-5 text-[#71827d] dark:text-white/45">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="h-3.5 w-3.5 shrink-0 text-[#168e78] dark:text-[#5be0bf]"
            >
              <rect x="5" y="10" width="14" height="10" rx="2" />
              <path
                d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"
                strokeLinecap="round"
              />
            </svg>
            <span>
              Published site content only; private CRM drafts and inbox
              messages are excluded.
            </span>
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-6">
          {loadErrors.length > 0 && (
            <p
              role="status"
              className="mb-4 rounded-xl border border-[#e8ca85] bg-[#fff8e8] px-4 py-3 text-xs leading-5 text-[#805a0c] dark:border-[#80652e] dark:bg-[#3b3018] dark:text-[#f6dc9a]"
            >
              Some public content could not be loaded, so results may be
              incomplete.
            </p>
          )}

          {loading ? (
            <ResultsSkeleton />
          ) : query.trim() ? (
            <section aria-labelledby="site-search-results-heading">
              <h3
                id="site-search-results-heading"
                aria-live="polite"
                className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#dce7e4] bg-white/80 px-3 py-1 text-xs font-semibold text-[#52676a] dark:border-white/10 dark:bg-white/[0.04] dark:text-white/70"
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#22a98a]"
                />
                {results.length} {results.length === 1 ? "match" : "matches"}
              </h3>
              {results.length ? (
                <ol className="site-search-results space-y-2.5">
                  {results.map((result) => (
                    <li key={result.id} className="site-search-result">
                      <Link
                        href={result.href}
                        scroll={!result.href.includes("?item=")}
                        onClick={closePanel}
                        className="site-search-result-card group flex min-w-0 items-center justify-between gap-4 rounded-xl border border-[#dce7e4] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#9bdcc8] hover:shadow-[0_8px_24px_rgba(27,79,63,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/10 dark:bg-[#102127] dark:hover:border-[#5be0bf]/40 dark:focus-visible:outline-[#5be0bf]"
                      >
                        <span className="min-w-0">
                          <span className="inline-flex rounded-full border border-[#b8e8d7] bg-[#eaf8f2] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#168e78] dark:border-[#2d705f] dark:bg-[#123a31] dark:text-[#83ddc7]">
                            {result.category}
                          </span>
                          <span className="mt-2 block break-words text-sm font-semibold text-[#183037] group-hover:text-[#116d5b] dark:text-white dark:group-hover:text-[#83e8cc]">
                            {result.title}
                          </span>
                          {result.description && (
                            <span className="mt-1 block line-clamp-2 break-words text-xs leading-5 text-[#65777a] dark:text-white/55">
                              {result.description}
                            </span>
                          )}
                        </span>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-4 w-4 shrink-0 text-[#168e78] transition-transform group-hover:translate-x-1 dark:text-[#5be0bf]"
                        >
                          <path
                            d="M7 17 17 7M7 7h10v10"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-xl border border-dashed border-[#b8ccc5] px-5 py-8 text-center text-sm text-[#65777a] dark:border-white/15 dark:text-white/60">
                  No matching information found. Try another keyword.
                </p>
              )}
            </section>
          ) : (
            <div className="site-search-empty-state relative isolate flex min-h-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#dce7e4] bg-gradient-to-br from-white via-[#f7fcfa] to-[#eef8f3] px-5 py-5 text-center dark:border-white/10 dark:from-[#102127] dark:via-[#0d2024] dark:to-[#123a31] sm:py-8">
              <div className="site-search-empty-orb relative z-10 mb-3 grid h-14 w-14 place-items-center rounded-full border border-[#b8e8d7] bg-gradient-to-br from-[#ddfbf2] to-[#85e1ca] text-[#116d5b] shadow-[0_12px_35px_rgba(27,139,112,0.2)] dark:border-[#2d705f] dark:from-[#1a5d4c] dark:to-[#35b997] dark:text-[#d1fff3]">
                <CompassIcon className="h-7 w-7" />
              </div>
              <p className="relative z-10 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#168e78] dark:text-[#5be0bf]">
                Explore the portfolio
              </p>
              <h3 className="site-search-empty-title relative z-10 mt-2 text-lg font-semibold tracking-tight text-[#183037] dark:text-white sm:text-xl">
                Find something worth exploring
              </h3>
              <p className="relative z-10 mt-2 max-w-md text-xs leading-5 text-[#65777a] dark:text-white/60 sm:text-sm">
                Search projects, skills, experience, and more from the public
                portfolio.
              </p>
              <div className="site-search-empty-suggestions relative z-10 mt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#82918c] dark:text-white/40">
                  Quick searches
                </p>
                <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                {["Projects", "Experience", "Skills", "Training"].map(
                  (term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        inputRef.current?.focus();
                      }}
                      className="rounded-full border border-[#cbded7] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#42615a] shadow-sm transition hover:-translate-y-0.5 hover:border-[#83d8c0] hover:bg-[#eaf8f2] hover:text-[#116d5b] hover:shadow-md active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/15 dark:bg-white/[0.04] dark:text-white/70 dark:hover:border-[#5be0bf]/50 dark:hover:bg-[#123a31] dark:hover:text-[#a5f1dd] dark:focus-visible:outline-[#5be0bf]"
                    >
                      {term}
                    </button>
                  ),
                )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </dialog>
  );
}
