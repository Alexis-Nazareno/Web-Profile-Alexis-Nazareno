"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { auth } from "../../lib/firebase";
import { usePortfolio } from "./PortfolioProvider";
import {
  markdownToHtml,
} from "../../lib/richText";
import { buildPortfolioContext } from "../../lib/portfolioChatContext.mjs";
import styles from "./PortfolioChatbot.module.css";

const publicSuggestions = [
  "What do you do?",
  "Tell me about your projects",
  "What technologies do you work with?",
];

const adminSuggestions = [
  "Explain a topic for me",
  "Help me brainstorm an idea",
  "Give me a quick summary",
];

export default function PortfolioChatbot({ mode = "admin" }) {
  const isPublic = mode === "public";
  const {
    home,
    about,
    experience,
    projects,
    achievements,
    workAchievements,
    highlights,
    loading: portfolioLoading,
  } = usePortfolio();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => [
    {
      role: "assistant",
      content: isPublic
        ? "Hi! Ask me about my work, projects, or skills. I’ll help you find the right answer."
        : "Hi! I’m your private CRM assistant. Ask about your portfolio, admin tasks, or any other topic.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewportMetrics, setViewportMetrics] = useState(null);
  const endOfMessagesRef = useRef(null);
  const inputRef = useRef(null);
  const portfolioContext = useMemo(
    () =>
      buildPortfolioContext({
        home,
        about,
        experience,
        projects,
        achievements,
        workAchievements,
        highlights,
      }),
    [
      home,
      about,
      experience,
      projects,
      achievements,
      workAchievements,
      highlights,
    ],
  );
  const isPublicContextLoading = isPublic && portfolioLoading;
  const suggestions = isPublic ? publicSuggestions : adminSuggestions;

  useEffect(() => {
    const visualViewport = window.visualViewport;
    const updateViewportMetrics = () => {
      const height = visualViewport?.height ?? window.innerHeight;
      const offsetTop = visualViewport?.offsetTop ?? 0;
      setViewportMetrics((current) =>
        current?.height === height && current?.offsetTop === offsetTop
          ? current
          : { height, offsetTop },
      );
    };

    updateViewportMetrics();
    visualViewport?.addEventListener("resize", updateViewportMetrics);
    visualViewport?.addEventListener("scroll", updateViewportMetrics);
    window.addEventListener("resize", updateViewportMetrics);

    return () => {
      visualViewport?.removeEventListener("resize", updateViewportMetrics);
      visualViewport?.removeEventListener("scroll", updateViewportMetrics);
      window.removeEventListener("resize", updateViewportMetrics);
    };
  }, []);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      endOfMessagesRef.current?.scrollIntoView({ behavior: "auto" });
    }
  }, [isOpen, viewportMetrics?.height]);

  useEffect(() => {
    if (!isOpen || window.innerWidth >= 768) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !isLoading) inputRef.current?.focus();
  }, [isOpen, isLoading]);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }, [input, isOpen]);

  const sendMessage = async (messageText = input) => {
    const text = messageText.trim();
    if (!text || isLoading || isPublicContextLoading) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsLoading(true);

    try {
      const requestHeaders = { "Content-Type": "application/json" };
      if (!isPublic) {
        const currentUser = auth.currentUser;
        if (!currentUser) {
          throw new Error("Please sign in again to use the AI assistant.");
        }
        requestHeaders.Authorization = `Bearer ${await currentUser.getIdToken()}`;
      }

      const response = await fetch(
        isPublic ? "/api/portfolio-chat" : "/api/admin-chat",
        {
          method: "POST",
          headers: requestHeaders,
          body: JSON.stringify({
            messages: nextMessages.slice(1).slice(isPublic ? -8 : -12),
            portfolioContext,
          }),
        },
      );
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("The assistant returned an invalid response. Try again.");
      }

      if (!response.ok) {
        throw new Error(result.error || "The assistant couldn’t reply. Try again.");
      }
      if (typeof result.reply !== "string" || !result.reply.trim()) {
        throw new Error("The assistant returned an empty reply. Try again.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The assistant couldn’t reply. Try again.",
      );
      setInput(text);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[80] flex flex-col items-end gap-3 sm:bottom-7 sm:right-7">
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Talk to Alexis's Assistant"
          style={
            viewportMetrics
              ? {
                  "--chat-viewport-height": `${viewportMetrics.height}px`,
                  "--chat-viewport-top": `${viewportMetrics.offsetTop}px`,
                }
              : undefined
          }
          className={`${styles.chatPanel} fixed inset-x-0 top-[var(--chat-viewport-top,0px)] z-[100] flex h-[var(--chat-viewport-height,100dvh)] w-screen max-h-[var(--chat-viewport-height,100dvh)] flex-col overflow-hidden rounded-none border-0 bg-white text-[#122126] shadow-[0_24px_70px_-20px_rgba(22,142,120,0.3),0_10px_28px_-18px_rgba(79,70,229,0.2)] md:relative md:inset-auto md:z-auto md:h-[min(680px,calc(100dvh-7.5rem))] md:w-[min(440px,calc(100vw-2rem))] md:max-h-none md:rounded-[1.75rem] md:border md:border-[#a5ded0] dark:border-cyan-200/20 dark:bg-[#07121b] dark:text-[#e8f4fa] dark:shadow-[0_28px_90px_-24px_rgba(34,211,238,0.38)]`}
        >
          <header
            className={`${styles.chatHeader} relative overflow-hidden border-b border-[#dce9e3] px-4 py-3 sm:px-5 dark:border-cyan-200/10`}
          >
            <div className="relative z-10 flex min-h-14 items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Image
                  src="/images/ask-me.png"
                  alt=""
                  width={64}
                  height={64}
                  className={`${styles.portraitGlow} h-14 w-14 shrink-0 object-contain`}
                />
                <h2 className="min-w-0 text-[1.05rem] font-semibold leading-tight tracking-tight text-white sm:text-[1.2rem]">
                  Talk to Alexis&apos;s Assistant
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setIsOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white transition hover:border-white/60 hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-[1.1rem] w-[1.1rem]"
                >
                  <path
                    d="m7 7 10 10M17 7 7 17"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </header>

          <div
            aria-live="polite"
            aria-relevant="additions text"
            className={`${styles.chatMessages} flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5`}
          >
            {messages.map((message, index) => {
              const isAssistant = message.role === "assistant";
              return (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex flex-col ${isAssistant ? "items-start" : "items-end"}`}
                >
                  <span className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#74847e] dark:text-slate-400/75">
                    {isAssistant ? "Alexis Assistant" : "You"}
                  </span>
                  <div
                    className={`max-w-[94%] break-words whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                      isAssistant
                        ? `${styles.markdown} rounded-bl-md border border-[#cce7dd] bg-white text-[#243a34] shadow-[0_8px_28px_-18px_rgba(22,142,120,0.26)] dark:border-cyan-100/10 dark:bg-[#111f2a] dark:text-slate-100 dark:shadow-[0_8px_28px_-18px_rgba(34,211,238,0.32)]`
                        : "rounded-br-md bg-gradient-to-br from-[#0f8e83] to-[#5145cd] text-white shadow-[0_10px_28px_-14px_rgba(79,70,229,0.38)] dark:bg-gradient-to-br dark:from-[#087f8c] dark:to-[#4f46a5] dark:shadow-[0_10px_28px_-14px_rgba(34,211,238,0.55)]"
                    }`}
                  >
                    {isAssistant ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: markdownToHtml(message.content),
                        }}
                      />
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && (
              <div className="grid gap-2 pt-1 sm:grid-cols-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isLoading || isPublicContextLoading}
                    onClick={() => void sendMessage(suggestion)}
                    className="rounded-xl border border-[#d6e8df] bg-white px-3.5 py-2.5 text-left text-xs leading-5 text-[#287565] transition hover:border-[#168e78]/55 hover:bg-[#effaf5] hover:text-[#126d5b] disabled:opacity-50 dark:border-cyan-100/10 dark:bg-white/[0.035] dark:text-slate-300 dark:hover:border-cyan-200/35 dark:hover:bg-cyan-200/[0.07] dark:hover:text-cyan-100"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <p
                  role="status"
                  className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[#dce9e3] bg-white px-4 py-3 text-sm text-[#667871] dark:border-cyan-100/10 dark:bg-[#111f2a] dark:text-slate-300"
                >
                  <span className={`${styles.thinkingDot} h-1.5 w-1.5 rounded-full bg-[#168e78] dark:bg-cyan-300`} />
                  <span className={`${styles.thinkingDot} h-1.5 w-1.5 rounded-full bg-[#168e78] [animation-delay:160ms] dark:bg-cyan-300`} />
                  <span className={`${styles.thinkingDot} h-1.5 w-1.5 rounded-full bg-[#168e78] [animation-delay:320ms] dark:bg-cyan-300`} />
                  <span className="ml-1">Thinking</span>
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#efcaca] bg-[#fff4f3] px-3.5 py-3 text-xs leading-5 text-[#a43832] dark:border-rose-300/20 dark:bg-rose-400/[0.07] dark:text-rose-200"
              >
                <p className="mb-1 font-semibold text-[#922d29] dark:text-rose-100">Couldn’t connect</p>
                <p>{error}</p>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
            className="border-t border-[#dce9e3] bg-[#f7faf9] px-3 pb-3 pt-3 sm:px-4 sm:pb-4 dark:border-cyan-100/10 dark:bg-[#09151f]"
          >
            <div className={`${styles.composer} flex items-end gap-2 rounded-[1.35rem] p-2`}>
              <label className="sr-only" htmlFor="admin-chat-message">
                Message the AI assistant
              </label>
              <textarea
                ref={inputRef}
                id="admin-chat-message"
                rows={1}
                maxLength={isPublic ? 900 : 1200}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder={
                  isPublicContextLoading
                    ? "Loading published profile..."
                    : isPublic
                      ? "Ask Alexis a question..."
                      : "Ask me anything..."
                }
                disabled={isLoading || isPublicContextLoading}
                className={`${styles.composerInput} max-h-28 min-h-11 flex-1 bg-transparent px-3 py-3 text-sm leading-5 text-[#18332d] placeholder:text-[#899791] disabled:opacity-60 dark:text-white dark:placeholder:text-slate-500`}
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={isLoading || !input.trim()}
                className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-[#21b995] via-[#168e78] to-[#5145cd] text-white shadow-[0_5px_20px_-8px_rgba(79,70,229,0.55)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-35 dark:from-cyan-300 dark:to-indigo-400 dark:text-[#07121b] dark:shadow-[0_5px_20px_-8px_rgba(103,232,249,0.8)]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-[1.15rem] w-[1.15rem]"
                >
                  <path
                    d="M12 19V5m0 0-6 6m6-6 6 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[10px] text-[#71827d] dark:text-slate-500">
              <span className="hidden md:inline">
                <kbd className="rounded border border-[#d8e5df] bg-white px-1 py-0.5 font-sans text-[#64766f] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                  Enter
                </kbd>{" "}
                to send
                <span className="mx-1.5 text-[#b2c1bb] dark:text-slate-700">·</span>
                <kbd className="rounded border border-[#d8e5df] bg-white px-1 py-0.5 font-sans text-[#64766f] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                  Shift + Enter
                </kbd>{" "}
                for a new line
              </span>
              <span>
                {isPublic
                  ? "Gemini AI · on Alexis’s behalf"
                  : "Private CRM assistant · general topics welcome"}
              </span>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        aria-label={
          isOpen
            ? "Close Talk to Alexis's Assistant"
            : "Open Talk to Alexis's Assistant"
        }
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`${styles.launcher} group relative flex h-24 w-24 items-center justify-center rounded-full transition duration-200 hover:scale-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 motion-reduce:transform-none motion-reduce:transition-none ${isOpen ? "hidden md:flex" : ""}`}
      >
        <Image
          src="/images/chatbot.png"
          alt=""
          width={96}
          height={96}
          priority
          className={`${styles.launcherImage} relative h-24 w-24 object-contain`}
        />
      </button>
    </div>
  );
}
