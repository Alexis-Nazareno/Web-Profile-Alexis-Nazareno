"use client";

import { useEffect, useRef, useState } from "react";
import CollectionHeader from "../components/CollectionHeader";
import CollectionPagination from "../components/CollectionPagination";
import OrganizationFilters, { useOrganizationFilter } from "../components/OrganizationFilters";
import { WorkAchievementsSkeleton } from "../components/PortfolioSkeleton";
import PdfDocumentViewer from "../components/PdfDocumentViewer";
import { usePortfolio } from "../components/PortfolioProvider";
import RichTextContent from "../components/RichTextContent";
import { sortTrainingByDate } from "../../lib/trainingDates.mjs";
import ScrollToHash from "../components/ScrollToHash";
import useSearchItemPage from "../components/useSearchItemPage";
import { searchAnchorId } from "../../lib/siteSearch.mjs";

const DOCUMENTS_PER_PAGE = 6;

function isPdfDocument(document) {
  const fileName = document.name || document.url || "";
  return (
    document.contentType?.toLowerCase() === "application/pdf" ||
    document.format?.toLowerCase() === "pdf" ||
    /\.pdf(?:$|[?#])/i.test(fileName)
  );
}

function DocumentPreviewDialog({ document, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (document && dialog && !dialog.open) dialog.showModal();
  }, [document]);

  if (!document) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="document-preview-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto h-[min(68dvh,34rem)] max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-hidden rounded-2xl border border-[#dce7e4] bg-white p-0 text-[#183037] shadow-2xl backdrop:bg-[#07191c]/75 dark:border-white/10 dark:bg-[#102127] dark:text-white sm:h-[88dvh]"
    >
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#e5eeea] px-4 py-3 dark:border-white/10 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">
              Document preview
            </p>
            <h2
              id="document-preview-title"
              className="mt-1 truncate font-semibold"
            >
              {document.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#dce7e4] text-[#52676a] transition hover:bg-[#f3f8f6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5 dark:focus-visible:outline-[#5be0bf]"
            aria-label="Close document preview"
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        {isPdfDocument(document) ? (
          <PdfDocumentViewer url={document.url} title={document.title} />
        ) : (
          <div className="grid min-h-0 flex-1 place-content-center gap-3 p-6 text-center">
            <p className="font-semibold">This document format can’t be previewed in the browser.</p>
            <p className="text-sm text-[#65777a] dark:text-white/60">
              Download the file to view it on your device.
            </p>
            <a
              href={document.url}
              download={document.name || undefined}
              className="mx-auto mt-2 inline-flex min-h-11 items-center rounded-xl bg-[#168e78] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
            >
              Download document
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}

export default function WorkAchievementsPage() {
  const { workAchievements, loading } = usePortfolio();
  const [selectedDocument, setSelectedDocument] = useState(null);
  const documents = sortTrainingByDate(
    workAchievements.filter((item) => item.document?.url),
  );
  const filter = useOrganizationFilter(documents);
  const [page, setPage] = useState(1);
  useSearchItemPage(filter.visibleEntries, DOCUMENTS_PER_PAGE, setPage);
  const pageCount = Math.max(
    1,
    Math.ceil(filter.visibleEntries.length / DOCUMENTS_PER_PAGE),
  );
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * DOCUMENTS_PER_PAGE;
  const pageEntries = filter.visibleEntries.slice(
    pageStart,
    pageStart + DOCUMENTS_PER_PAGE,
  );

  if (loading) return <WorkAchievementsSkeleton />;

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
      <CollectionHeader
        eyebrow="Beyond work · Learning & growth"
        title="Work achievements."
        description="A collection of milestones and achievements from my work journey."
        count={documents.length}
        countLabel={documents.length === 1 ? "document" : "documents"}
      />
      {documents.length ? (
        <section className="mt-10 sm:mt-12" aria-labelledby="achievements-heading">
          <OrganizationFilters
            headingId="achievements-heading"
            heading="My documents"
            allLabel="All documents"
            groupLabel="Filter documents by organization"
            total={documents.length}
            filter={filter}
            onSelectionChange={() => setPage(1)}
          />
          <CollectionPagination
            itemCount={filter.visibleEntries.length}
            currentPage={currentPage}
            pageSize={DOCUMENTS_PER_PAGE}
            itemLabel="documents"
            onPageChange={setPage}
          />
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {pageEntries.map(({ item }, pageIndex) => (
              <article
                key={item.id}
                id={searchAnchorId("Work Achievement", item.id)}
                className="scroll-mt-24 group relative flex min-w-0 overflow-hidden rounded-2xl border border-[#9bdcc8] bg-gradient-to-br from-[#f7fffc] via-white to-[#eaf8f2] shadow-[0_12px_30px_rgba(16,54,48,0.06)] transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-[#60c9aa] hover:shadow-[0_18px_38px_rgba(16,54,48,0.13)] motion-reduce:transition-none dark:border-[#2d705f] dark:from-[#123a31] dark:via-[#102127] dark:to-[#0d2024] dark:hover:border-[#5be0bf]/60 dark:hover:shadow-[0_18px_38px_rgba(0,0,0,0.32)]"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#21b995] via-[#a5e5ce] to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div
                  className="relative flex min-w-0 flex-1 flex-col p-6 motion-safe:animate-[collection-card-enter_460ms_cubic-bezier(0.2,0.8,0.2,1)_both] sm:p-7"
                  style={{ animationDelay: `${pageIndex * 65}ms` }}
                >
                  <div className="flex min-w-0 items-start justify-between gap-4">
                    <p className="break-words text-[10px] font-semibold uppercase leading-5 tracking-[0.16em] text-[#168e78] dark:text-[#5be0bf]">
                      {item.organization?.trim() || "Learning & credentials"}
                    </p>
                    {item.date && (
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-[#e8f7f2] px-2.5 py-1 text-[10px] font-medium text-[#168e78] dark:bg-[#123a34] dark:text-[#83e6ce]">
                        {item.date}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 break-words text-xl font-semibold leading-snug text-[#183037] dark:text-white">
                    {item.title}
                  </h3>
                  {item.description && (
                    <RichTextContent
                      content={item.description}
                      className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-[#65777a] dark:text-white/65"
                    />
                  )}
                  <div className="mt-auto pt-6">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDocument({
                          ...item.document,
                          title: item.title,
                        })
                      }
                      className="inline-flex w-fit items-center gap-2.5 rounded-xl border border-[#0f766e] bg-[#168e78] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#0f766e] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] motion-reduce:transition-none dark:border-[#5be0bf] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-4 w-4 shrink-0"
                      >
                        <path
                          d="M7 3.75h7l4.5 4.5v12H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M14 3.75v4.5h4.5M9 12h6m-6 3.5h6"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Open document
                      <span className="sr-only"> for {item.title}</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-12 rounded-2xl border border-dashed border-[#b8ccc5] px-6 py-12 text-center text-[#65777a] dark:border-white/15 dark:text-white/60">
          No work achievement documents have been published yet.
        </p>
      )}
      <DocumentPreviewDialog
        document={selectedDocument}
        onClose={() => setSelectedDocument(null)}
      />
      <ScrollToHash key={currentPage} />
    </div>
  );
}
