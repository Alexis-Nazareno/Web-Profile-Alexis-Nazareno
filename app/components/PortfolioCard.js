"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PortfolioImage from "./PortfolioImage";
import RichTextContent from "./RichTextContent";
import { searchAnchorId } from "../../lib/siteSearch.mjs";

export default function PortfolioCard({
  item,
  kind = "project",
  showcase = false,
  centerTitle = false,
  centerMetadata = false,
  showDescription = true,
}) {
  const images = item.images || [];
  const visibleImages = images.slice(0, 3);
  const isProject = kind === "project";
  const compactShowcase = showcase && isProject;
  const canPreviewImages = compactShowcase || kind === "achievement";
  const [previewImage, setPreviewImage] = useState(null);
  const previewTriggerRef = useRef(null);
  const closePreviewButtonRef = useRef(null);

  useEffect(() => {
    if (!previewImage) return undefined;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setPreviewImage(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    closePreviewButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      previewTriggerRef.current?.focus();
    };
  }, [previewImage]);

  const openImagePreview = (image, index, event) => {
    previewTriggerRef.current = event.currentTarget;
    setPreviewImage({ image, index });
  };

  return (
    <article
      id={isProject && item.id != null ? searchAnchorId("Project", item.id) : undefined}
      className={`scroll-mt-24 group overflow-hidden rounded-[1.4rem] border border-[#9bdcc8] bg-gradient-to-br from-[#f7fffc] via-white to-[#eaf8f2] shadow-[0_12px_30px_rgba(16,54,48,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[#65c9a9] hover:shadow-[0_18px_42px_rgba(16,54,48,0.12)] dark:border-[#2d705f] dark:from-[#123a31] dark:via-[#102127] dark:to-[#0d2024] dark:hover:border-[#4ed8b6]/60 dark:hover:shadow-[0_18px_42px_rgba(0,0,0,0.25)] ${!isProject ? "training-card-shine" : ""} ${showcase && isProject ? "project-showcase-card" : ""}`}
    >
      {images.length > 0 ? (
        <div className={`grid ${compactShowcase ? "aspect-[2/1] rounded-t-[1.3rem]" : "aspect-[1.8/1]"} grid-cols-2 gap-1 overflow-hidden bg-[#e8f1ee] dark:bg-[#183037] ${!isProject && images.length > 2 ? "grid-rows-2" : ""}`}>
          {visibleImages.map((image, index) =>
            canPreviewImages ? (
              <button
                key={image.publicId || image.id || image.url}
                type="button"
                aria-label={`View ${item.title}, image ${index + 1}, full size`}
                onClick={(event) => openImagePreview(image, index, event)}
                className={`group/image relative m-0 block h-full w-full min-h-0 min-w-0 appearance-none overflow-hidden border-0 bg-transparent p-0 cursor-zoom-in focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#168e78] ${
                  images.length === 1
                    ? "col-span-2"
                    : images.length > 2 && index === 0
                      ? "row-span-2"
                      : ""
                }`}
              >
                <PortfolioImage
                  url={image.url}
                  alt={`${item.title}, image ${index + 1}`}
                  objectFit={compactShowcase ? "cover" : "contain"}
                  className="h-full w-full bg-[#e8f1ee] transition-transform duration-300 group-hover/image:scale-[1.025] dark:bg-[#183037] motion-reduce:transition-none"
                />
                <span className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-[#071917]/55 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover/image:opacity-100 motion-reduce:transition-none">
                  <span className="mb-3 rounded-full border border-white/25 bg-[#071917]/75 px-3 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-sm">
                    View full image
                  </span>
                </span>
              </button>
            ) : (
              <PortfolioImage
                key={image.publicId || image.id || image.url}
                url={image.url}
                alt={`${item.title}, image ${index + 1}`}
                objectFit={isProject ? "cover" : "contain"}
                className={`min-h-0 min-w-0 ${
                  images.length === 1
                    ? "col-span-2"
                    : images.length > 2 && index === 0
                      ? "row-span-2"
                      : ""
                }`}
              />
            ),
          )}
        </div>
      ) : showcase && isProject ? (
        <div className="project-showcase-art relative flex aspect-[2/1] items-end overflow-hidden bg-gradient-to-br from-[#d6f2e6] via-[#dff3ea] to-[#bce6d6] p-5 dark:from-[#194a3d] dark:via-[#123b33] dark:to-[#102b2b]">
          <div aria-hidden="true" className="project-showcase-orbit absolute -right-10 -top-20 h-56 w-56 rounded-full border border-[#35aa8d]/25 dark:border-[#79e5c4]/20" />
          <div aria-hidden="true" className="project-showcase-orbit project-showcase-orbit-inner absolute -right-1 -top-11 h-40 w-40 rounded-full border border-[#35aa8d]/25 dark:border-[#79e5c4]/20" />
          <div aria-hidden="true" className="project-showcase-illustration absolute left-1/2 top-1/2 w-[46%] max-w-40">
            <div className="overflow-hidden rounded-xl border border-[#79cdb3]/70 bg-white/70 shadow-[0_12px_28px_rgba(16,70,57,0.12)] dark:border-[#5dc9a8]/30 dark:bg-[#102d2b]/90">
              <div className="flex items-center gap-1 border-b border-[#a5d9cd]/60 px-3 py-2 dark:border-white/10">
                <span className="h-1.5 w-1.5 rounded-full bg-[#55b99b]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#8ccdb8]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#b1dfcf]" />
              </div>
              <div className="flex items-center gap-3 px-3 py-3">
                <svg viewBox="0 0 32 32" fill="none" className="h-8 w-8 shrink-0 text-[#168e78] dark:text-[#83ddc7]">
                  <path d="m11 10-6 6 6 6m10-12 6 6-6 6m-3-15-4 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="flex flex-1 flex-col gap-1.5">
                  <span className="h-1 w-full rounded-full bg-[#75c7aa]/70" />
                  <span className="h-1 w-3/4 rounded-full bg-[#75c7aa]/40" />
                  <span className="h-1 w-1/2 rounded-full bg-[#75c7aa]/40" />
                </div>
              </div>
            </div>
          </div>
          <span className="relative rounded-full border border-[#a5d9cd] bg-white/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#236c5d] dark:border-white/15 dark:bg-[#102127]/80 dark:text-[#83ddc7]">
            Selected work
          </span>
        </div>
      ) : (
        <div className="relative flex aspect-[1.8/1] items-end overflow-hidden bg-gradient-to-br from-[#e7f7f0] via-[#dff2e9] to-[#d4eee4] p-5 dark:from-[#173d36] dark:via-[#123a31] dark:to-[#102127]">
          <div
            aria-hidden="true"
            className="absolute -right-8 -top-20 h-56 w-56 rounded-full border border-[#2cae91]/20"
          />
          <div
            aria-hidden="true"
            className="absolute -right-2 -top-14 h-44 w-44 rounded-full border border-[#2cae91]/20"
          />
          <span className="relative rounded-full border border-[#a5d9cd] bg-white/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#236c5d] dark:border-white/15 dark:bg-[#102127]/80 dark:text-[#83ddc7]">
            {isProject ? "Selected work" : "Learning & credentials"}
          </span>
        </div>
      )}

      <div
        className={
          compactShowcase
            ? "flex flex-1 flex-col p-5 sm:p-6"
            : "p-6 sm:p-7"
        }
      >
        {(!showcase || item.date || item.organization) && (
          centerMetadata ? (
            <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
              {item.date && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c9e6da] bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#527068] shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-white/65">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-3.5 w-3.5 text-[#168e78] dark:text-[#5be0bf]"
                  >
                    <rect
                      x="3.5"
                      y="5"
                      width="13"
                      height="12"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M6.5 3.5v3M13.5 3.5v3M4 8.5h12"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.4"
                    />
                  </svg>
                  {item.date}
                </span>
              )}
              {item.organization && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c9e6da] bg-[#eaf7f1] px-3 py-1.5 text-[11px] font-medium text-[#168e78] dark:border-[#2d705f] dark:bg-[#123a31] dark:text-[#83ddc7]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      d="M3.5 16.5h13M5 16.5V6.25L10 3.5l5 2.75V16.5M7.5 8h.01M10 8h.01M12.5 8h.01M7.5 11h.01M10 11h.01M12.5 11h.01"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.4"
                    />
                  </svg>
                  {item.organization}
                </span>
              )}
            </div>
          ) : (
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b7b7f] dark:text-white/50">
              {item.date && <span>{item.date}</span>}
              {item.date && item.organization && <span aria-hidden="true">/</span>}
              {item.organization && <span>{item.organization}</span>}
            </div>
          )
        )}
        <h2
          className={`font-semibold tracking-tight text-[#122126] transition group-hover:text-[#168e78] ${
            compactShowcase
              ? "line-clamp-2 min-h-12 text-lg leading-6"
              : "text-xl"
          } ${centerTitle ? "text-center" : ""} dark:text-white dark:group-hover:text-[#5be0bf]`}
        >
          {item.title}
        </h2>
        {showDescription && item.description && (
          <RichTextContent
            content={item.description}
            className={`mt-3 whitespace-pre-wrap text-sm leading-6 text-[#66777b] dark:text-white/65 ${
              compactShowcase
                ? "line-clamp-3 [&_h1]:my-0 [&_h2]:my-0 [&_h3]:my-0 [&_ol]:my-0 [&_p+p]:mt-0 [&_ul]:my-0"
                : ""
            }`}
          />
        )}
        {item.technologies?.length > 0 && (
          <ul className={`${compactShowcase ? "mt-4" : "mt-5"} flex flex-wrap gap-2`}>
            {item.technologies.map((technology) => (
              <li
                key={technology}
                className={showcase && isProject ? "rounded-md border border-[#c5e3d8] bg-[#eaf7f1] px-2.5 py-1 text-xs font-medium text-[#386e5e] dark:border-[#346456] dark:bg-[#183b32] dark:text-[#a6dfca]" : "rounded-full bg-[#f0f5f3] px-3 py-1 text-xs text-[#48635f] dark:bg-white/5 dark:text-white/65"}
              >
                {technology}
              </li>
            ))}
          </ul>
        )}
        {isProject && (item.liveUrl || item.sourceUrl) && (
          <div
            className={
              compactShowcase
                ? "mt-auto flex flex-wrap items-center justify-center gap-2 border-t border-[#e7eeeb] pt-4 dark:border-white/10"
                : "mt-6 flex flex-wrap gap-5 border-t border-[#e7eeeb] pt-4 text-sm font-semibold dark:border-white/10"
            }
          >
            {item.liveUrl && (
              <a
                href={item.liveUrl}
                target="_blank"
                rel="noreferrer"
                className={
                  compactShowcase
                    ? "group/live inline-flex min-h-10 items-center gap-2 rounded-full border border-[#9bdcc8] bg-white/60 py-1.5 pl-4 pr-2 text-sm font-semibold text-[#126d5b] transition duration-300 hover:-translate-y-0.5 hover:border-[#168e78] hover:bg-[#eaf7f1] hover:shadow-[0_5px_14px_rgba(22,142,120,0.12)] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] motion-reduce:transition-none dark:border-[#2d705f] dark:bg-white/[0.035] dark:text-[#83ddc7] dark:hover:border-[#4ed8b6] dark:hover:bg-[#123a31] dark:hover:shadow-[0_5px_14px_rgba(78,216,182,0.1)] dark:focus-visible:outline-[#5be0bf]"
                    : "inline-flex items-center gap-1.5 text-[#168e78] hover:text-[#0e5e50] dark:text-[#5be0bf] dark:hover:text-white"
                }
              >
                <span>{compactShowcase ? "Visit live project" : "Live project"}</span>
                {compactShowcase ? (
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eaf7f1] text-[#168e78] transition duration-300 group-hover/live:translate-x-1 group-hover/live:bg-[#168e78] group-hover/live:text-white dark:bg-[#123a31] dark:text-[#83ddc7] dark:group-hover/live:bg-[#4ed8b6] dark:group-hover/live:text-[#062822]">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-4 w-4 transition-transform duration-300 group-hover/live:translate-x-0.5 motion-reduce:transition-none"
                    >
                      <path
                        d="M4.5 10h10m-4-4 4 4-4 4"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.7"
                      />
                    </svg>
                  </span>
                ) : (
                  <span aria-hidden="true">↗</span>
                )}
              </a>
            )}
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={
                  compactShowcase
                    ? "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#c5e3d8] px-3.5 py-1.5 text-sm font-medium text-[#526e6b] transition duration-200 hover:-translate-y-0.5 hover:border-[#65c9a9] hover:bg-[#eaf7f1] hover:text-[#126d5b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] motion-reduce:transition-none dark:border-[#346456] dark:text-white/65 dark:hover:border-[#4ed8b6] dark:hover:bg-[#123a31] dark:hover:text-[#83ddc7] dark:focus-visible:outline-[#5be0bf]"
                    : "inline-flex items-center gap-1.5 text-[#65777a] hover:text-[#168e78] dark:text-white/65 dark:hover:text-[#5be0bf]"
                }
              >
                Source code <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        )}
      </div>
      {previewImage &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Full-size image for ${item.title}`}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#061214]/90 p-4 backdrop-blur-md sm:p-8"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setPreviewImage(null);
              }
            }}
          >
            <div className="flex max-h-full w-full max-w-6xl flex-col gap-3">
              <div className="flex items-center justify-between gap-4 text-white">
                <p className="min-w-0 truncate text-sm font-medium sm:text-base">
                  {item.title}
                  <span className="ml-2 text-white/60">
                    Image {previewImage.index + 1} of {visibleImages.length}
                  </span>
                </p>
                <button
                  ref={closePreviewButtonRef}
                  type="button"
                  aria-label="Close full-size image"
                  onClick={() => setPreviewImage(null)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xl text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-5 w-5"
                  >
                    <path
                      d="m5 5 10 10M15 5 5 15"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.7"
                    />
                  </svg>
                </button>
              </div>
              <div className="relative h-[min(78vh,850px)] w-full overflow-hidden rounded-xl border border-white/15 bg-black/20 shadow-2xl">
                <PortfolioImage
                  url={previewImage.image.url}
                  alt={`${item.title}, image ${previewImage.index + 1}, full size`}
                  objectFit="contain"
                  transparent
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </article>
  );
}
