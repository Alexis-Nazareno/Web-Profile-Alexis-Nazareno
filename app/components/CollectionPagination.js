export default function CollectionPagination({
  itemCount,
  currentPage,
  pageSize,
  itemLabel,
  onPageChange,
}) {
  const pageCount = Math.max(1, Math.ceil(itemCount / pageSize));
  if (itemCount <= pageSize) return null;

  const firstItem = (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, itemCount);

  return (
    <nav
      aria-label={`${itemLabel} pages`}
      className="mt-5 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-[#65777a] dark:text-white/60">
        Showing {firstItem}–{lastItem} of {itemCount} {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="min-h-10 rounded-full border border-[#cbded7] bg-white px-4 py-2 text-sm font-medium text-[#48635b] transition hover:border-[#168e78] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-white/5 dark:text-white/75 dark:hover:border-[#5be0bf]"
        >
          Previous
        </button>
        <span
          aria-live="polite"
          className="px-2 text-sm font-medium text-[#48635b] dark:text-white/75"
        >
          Page {currentPage} of {pageCount}
        </span>
        <button
          type="button"
          disabled={currentPage === pageCount}
          onClick={() =>
            onPageChange(Math.min(pageCount, currentPage + 1))
          }
          className="min-h-10 rounded-full border border-[#168e78] bg-[#168e78] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#5be0bf] dark:bg-[#5be0bf] dark:text-[#102127] dark:hover:bg-[#a3f3df]"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
