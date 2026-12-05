"use client";

import { useEffect, useRef, useState } from "react";

export default function PdfDocumentViewer({ url, title }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let loadingTask;

    setPdfDocument(null);
    setPageNumber(1);
    setPageCount(0);
    setLoading(true);
    setError("");

    async function loadDocument() {
      try {
        const pdfjs = await import("pdfjs-dist");
        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        loadingTask = pdfjs.getDocument({ url });
        const loadedDocument = await loadingTask.promise;
        if (cancelled) return;

        setPdfDocument(loadedDocument);
        setPageCount(loadedDocument.numPages);
        setLoading(false);
      } catch (loadError) {
        if (cancelled) return;
        console.error("Could not load PDF document preview:", loadError);
        setError("This PDF could not be loaded. Please try again later.");
        setLoading(false);
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch((destroyError) => {
          console.error("Could not stop the PDF preview worker:", destroyError);
        });
      }
    };
  }, [url]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const observer = new ResizeObserver(() => {
      setContainerWidth(container.clientWidth);
    });
    observer.observe(container);
    setContainerWidth(container.clientWidth);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfDocument || !canvas || containerWidth <= 0) return undefined;

    let cancelled = false;
    let renderTask;
    setRendering(true);
    setError("");

    async function renderPage() {
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(
          1,
          Math.max(0.1, (containerWidth - 48) / baseViewport.width),
        );
        const scale = fitScale * zoom;
        const viewport = page.getViewport({ scale });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const context = canvas.getContext("2d");

        if (!context) throw new Error("Could not initialize the PDF canvas.");

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        const renderViewport = page.getViewport({ scale: scale * pixelRatio });
        renderTask = page.render({
          canvasContext: context,
          viewport: renderViewport,
        });
        await renderTask.promise;
      } catch (renderError) {
        if (cancelled || renderError.name === "RenderingCancelledException") {
          return;
        }
        console.error("Could not render PDF page:", renderError);
        setError("This PDF page could not be displayed.");
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [containerWidth, pageNumber, pdfDocument, zoom]);

  const controlClassName =
    "grid h-9 w-9 place-items-center rounded-lg border border-[#dce7e4] text-[#365054] transition hover:border-[#21b995] hover:bg-[#effbf6] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:border-white/15 dark:text-white/75 dark:hover:border-[#4ed8b6] dark:hover:bg-white/5 dark:focus-visible:outline-[#5be0bf]";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#e5eeea] bg-[#f7fbfa] px-3 py-2 dark:border-white/10 dark:bg-[#0b1c22] sm:px-5">
        <div role="group" aria-label="PDF page controls" className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous page"
            disabled={!pdfDocument || pageNumber <= 1 || rendering}
            onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
            className={controlClassName}
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="m12.5 4-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span aria-live="polite" className="min-w-20 text-center text-xs font-medium tabular-nums text-[#52676a] dark:text-white/70">
            {loading ? "Loading" : `${pageNumber} / ${pageCount || 1}`}
          </span>
          <button
            type="button"
            aria-label="Next page"
            disabled={!pdfDocument || pageNumber >= pageCount || rendering}
            onClick={() => setPageNumber((current) => Math.min(pageCount, current + 1))}
            className={controlClassName}
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="m7.5 4 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div role="group" aria-label="PDF zoom controls" className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={!pdfDocument || zoom <= 0.75 || rendering}
            onClick={() => setZoom((current) => Math.max(0.75, current - 0.25))}
            className={controlClassName}
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          <span aria-live="polite" className="min-w-10 text-center text-xs font-medium tabular-nums text-[#52676a] dark:text-white/70">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={!pdfDocument || zoom >= 2 || rendering}
            onClick={() => setZoom((current) => Math.min(2, current + 0.25))}
            className={controlClassName}
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M10 4v12m-6-6h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        aria-busy={loading || rendering}
        className="relative min-h-0 flex-1 overflow-auto bg-[#e8eeec] p-4 dark:bg-[#09171b] sm:p-6"
      >
        {(loading || rendering) && (
          <p role="status" className="absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#52676a] shadow dark:bg-[#102127]/90 dark:text-white/70">
            {loading ? "Loading document…" : "Rendering page…"}
          </p>
        )}
        {error ? (
          <p role="alert" className="mx-auto mt-8 max-w-md rounded-xl border border-[#efb2ad] bg-white p-5 text-center text-sm text-[#9f3026] dark:border-[#783c39] dark:bg-[#102127] dark:text-[#ffb9b2]">
            {error}
          </p>
        ) : (
          <div className="flex min-h-full min-w-full justify-center">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`${title}, page ${pageNumber} of ${pageCount || 1}`}
              className="h-auto max-w-none self-start bg-white shadow-[0_8px_28px_rgba(0,0,0,0.2)]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
