"use client";

import { useEffect } from "react";

export default function ScrollToHash() {
  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (!targetId) return undefined;

    const target = document.getElementById(targetId);
    if (!target) return undefined;

    const frameId = window.requestAnimationFrame(() => {
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });

      const url = new URL(window.location.href);
      if (url.searchParams.has("item")) {
        url.searchParams.delete("item");
        url.hash = "";
        window.history.replaceState(
          window.history.state,
          "",
          `${url.pathname}${url.search}`,
        );
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return null;
}
