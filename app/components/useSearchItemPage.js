"use client";

import { useEffect } from "react";

export default function useSearchItemPage(entries, pageSize, setPage) {
  useEffect(() => {
    const itemId = new URLSearchParams(window.location.search).get("item");
    if (!itemId) return;

    const itemIndex = entries.findIndex(
      ({ item }) => String(item.id) === itemId,
    );
    if (itemIndex < 0) return;

    const targetPage = Math.floor(itemIndex / pageSize) + 1;
    setPage((currentPage) =>
      currentPage === targetPage ? currentPage : targetPage,
    );
  }, [entries, pageSize, setPage]);
}
