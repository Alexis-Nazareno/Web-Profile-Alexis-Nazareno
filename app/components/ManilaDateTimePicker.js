"use client";

import { useEffect, useId, useRef, useState } from "react";
import AdminFieldLabel from "./AdminFieldLabel";

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const manilaDateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function getManilaToday() {
  const parts = Object.fromEntries(
    manilaDateParts
      .formatToParts(new Date())
      .filter((part) => part.type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  );
  return { year: parts.year, month: parts.month, day: parts.day };
}

function parseValue(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return null;

  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }
  return { year, month, day, hour, minute };
}

function formatValue(value) {
  const selected = parseValue(value);
  if (!selected) return "";
  const date = new Date(Date.UTC(selected.year, selected.month - 1, selected.day));
  const hour = selected.hour % 12 || 12;
  const minute = String(selected.minute).padStart(2, "0");
  return `${dateFormatter.format(date)} · ${hour}:${minute} ${selected.hour < 12 ? "AM" : "PM"}`;
}

function monthStart(year, month) {
  return new Date(Date.UTC(year, month - 1, 1));
}

function formatDateValue(year, month, day, hour, minute) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export default function ManilaDateTimePicker({
  label,
  value = "",
  onChange,
  className = "",
}) {
  const selected = parseValue(value);
  const today = getManilaToday();
  const timeFieldId = useId();
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [view, setView] = useState(() =>
    selected
      ? monthStart(selected.year, selected.month)
      : monthStart(today.year, today.month),
  );
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);

  const updateAlignment = () => {
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const popupWidth = Math.min(336, window.innerWidth - 32);
    setAlignRight(bounds.left + popupWidth > window.innerWidth);
  };

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updateAlignment);
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updateAlignment);
    };
  }, [open]);

  const currentMonth = view.getUTCMonth() + 1;
  const currentYear = view.getUTCFullYear();
  const startOffset = (view.getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(currentYear, currentMonth, 0)).getUTCDate();
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = index - startOffset + 1;
    const date = new Date(Date.UTC(currentYear, currentMonth - 1, day));
    return {
      day: date.getUTCDate(),
      month: date.getUTCMonth() + 1,
      year: date.getUTCFullYear(),
      inMonth: day > 0 && day <= dayCount,
    };
  });
  const hour24 = selected?.hour ?? 9;
  const hour12 = hour24 % 12 || 12;
  const minute = selected?.minute ?? 0;
  const setDateTime = (year, month, day, hour = hour24, minutes = minute) => {
    onChange(formatDateValue(year, month, day, hour, minutes));
  };
  const updateTime = (nextHour12, nextMinute, period) => {
    const date = selected || {
      year: currentYear,
      month: currentMonth,
      day: today.getDate(),
    };
    const hour = (nextHour12 % 12) + (period === "PM" ? 12 : 0);
    setDateTime(date.year, date.month, date.day, hour, nextMinute);
  };
  const moveMonth = (amount) => {
    setView(monthStart(currentYear, currentMonth + amount));
  };

  return (
    <div ref={wrapperRef} className={`group/field relative min-w-0 ${className}`}>
      <AdminFieldLabel>{label}</AdminFieldLabel>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${formatValue(value) || "Choose date and time"}`}
        onClick={() => {
          if (!open) {
            if (selected) setView(monthStart(selected.year, selected.month));
            updateAlignment();
          }
          setOpen((current) => !current);
        }}
        className="group flex min-h-[46px] w-full min-w-0 items-center gap-3 rounded-xl border border-[#cbd9d5] bg-white px-3.5 py-2.5 text-left text-[#122126] shadow-sm outline-none transition hover:border-[#22a98a] hover:shadow-[0_4px_14px_rgba(16,54,48,0.08)] focus-visible:border-[#22a98a] focus-visible:ring-2 focus-visible:ring-[#22a98a]/20 dark:border-white/15 dark:bg-[#0b1c22] dark:text-white dark:hover:border-[#5be0bf] dark:focus-visible:border-[#5be0bf] dark:focus-visible:ring-[#5be0bf]/20"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#eaf8f2] text-[#168e78] transition group-hover:bg-[#d9f3e9] dark:bg-[#123a31] dark:text-[#5be0bf] dark:group-hover:bg-[#19483b]">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <rect x="3.5" y="5" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M7.5 3.5v3M16.5 3.5v3M4 9.5h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
            <path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2.3" />
          </svg>
        </span>
        <span className={`min-w-0 flex-1 truncate text-sm font-medium ${selected ? "" : "text-[#7b898a] dark:text-white/45"}`}>
          {formatValue(value) || "Select date and time"}
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`h-4 w-4 shrink-0 text-[#789087] transition-transform duration-200 dark:text-white/50 ${open ? "rotate-180" : ""}`}>
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
        </svg>
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label={`${label} calendar`}
          tabIndex={-1}
          style={{ width: "min(21rem, calc(100vw - 2rem))" }}
          className={`fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#dce7e4] bg-white p-4 text-[#183037] shadow-[0_20px_60px_rgba(8,28,30,0.2)] outline-none motion-safe:animate-admin-enter sm:absolute sm:top-full sm:mt-2 sm:translate-x-0 sm:translate-y-0 ${alignRight ? "sm:right-0 sm:left-auto sm:origin-top-right" : "sm:left-0 sm:right-auto sm:origin-top-left"} dark:border-white/10 dark:bg-[#102127] dark:text-white dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)]`}
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#168e78] dark:text-[#5be0bf]">Choose a date</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">{monthFormatter.format(view)}</h3>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => moveMonth(-1)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce7e4] text-[#526e6b] transition hover:border-[#9bdcc8] hover:bg-[#f2faf7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#168e78] dark:border-white/10 dark:text-white/70 dark:hover:border-[#2d705f] dark:hover:bg-white/5 dark:focus-visible:outline-[#5be0bf]"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => moveMonth(1)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce7e4] text-[#526e6b] transition hover:border-[#9bdcc8] hover:bg-[#f2faf7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#168e78] dark:border-white/10 dark:text-white/70 dark:hover:border-[#2d705f] dark:hover:bg-white/5 dark:focus-visible:outline-[#5be0bf]"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
              </button>
            </div>
          </div>

          <div className="mb-1 grid grid-cols-7">
            {["M", "T", "W", "T", "F", "S", "S"].map((weekday, index) => (
              <span key={`${weekday}-${index}`} aria-hidden="true" className="grid h-8 place-items-center text-[10px] font-bold uppercase tracking-wider text-[#81948c] dark:text-white/40">
                {weekday}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((date, index) => {
              const isSelected = selected?.year === date.year && selected?.month === date.month && selected?.day === date.day;
              const isToday = today.year === date.year && today.month === date.month && today.day === date.day;
              return (
                <button
                  key={`${date.year}-${date.month}-${date.day}`}
                  type="button"
                  aria-label={dateFormatter.format(new Date(Date.UTC(date.year, date.month - 1, date.day)))}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setView(monthStart(date.year, date.month));
                    setDateTime(date.year, date.month, date.day);
                  }}
                  className={`relative mx-auto grid h-9 w-9 place-items-center rounded-xl text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#168e78] dark:focus-visible:outline-[#5be0bf] ${
                    isSelected
                      ? "bg-[#168e78] text-white shadow-[0_4px_12px_rgba(22,142,120,0.3)] dark:bg-[#4ed8b6] dark:text-[#09201e]"
                      : date.inMonth
                        ? "text-[#385257] hover:bg-[#eaf7f2] hover:text-[#126d5b] dark:text-white/80 dark:hover:bg-[#153932] dark:hover:text-[#a7eed9]"
                        : "text-[#b2bfbb] hover:bg-[#f2f8f6] dark:text-white/25 dark:hover:bg-white/5"
                  }`}
                >
                  {date.day}
                  {isToday && !isSelected && <span aria-hidden="true" className="absolute bottom-1 h-1 w-1 rounded-full bg-[#21b995] dark:bg-[#5be0bf]" />}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[#e4ece9] pt-4 dark:border-white/10">
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor={`hour-${timeFieldId}`} className="text-xs font-semibold uppercase tracking-[0.14em] text-[#526e6b] dark:text-white/60">Time · Manila</label>
              <span className="text-xs tabular-nums text-[#81948c] dark:text-white/40">{selected ? formatValue(value).split(" · ")[1] : "Set a time"}</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
              <select
                id={`hour-${timeFieldId}`}
                aria-label="Hour"
                disabled={!selected}
                value={hour12}
                onChange={(event) => updateTime(Number(event.target.value), minute, hour24 < 12 ? "AM" : "PM")}
                className="min-w-0 rounded-lg border border-[#dce7e4] bg-[#f7fbfa] px-3 py-2.5 text-sm font-medium outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf]"
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}</option>)}
              </select>
              <span aria-hidden="true" className="font-semibold text-[#81948c]">:</span>
              <select
                aria-label="Minute"
                disabled={!selected}
                value={minute}
                onChange={(event) => updateTime(hour12, Number(event.target.value), hour24 < 12 ? "AM" : "PM")}
                className="min-w-0 rounded-lg border border-[#dce7e4] bg-[#f7fbfa] px-3 py-2.5 text-sm font-medium outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf]"
              >
                {Array.from({ length: 60 }, (_, value) => <option key={value} value={value}>{String(value).padStart(2, "0")}</option>)}
              </select>
              <select
                aria-label="AM or PM"
                disabled={!selected}
                value={hour24 < 12 ? "AM" : "PM"}
                onChange={(event) => updateTime(hour12, minute, event.target.value)}
                className="rounded-lg border border-[#dce7e4] bg-[#f7fbfa] px-3 py-2.5 text-sm font-semibold outline-none transition focus:border-[#22a98a] focus:ring-2 focus:ring-[#22a98a]/20 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#0b1c22] dark:text-white dark:focus:border-[#5be0bf]"
              >
                <option>AM</option>
                <option>PM</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setView(monthStart(today.year, today.month));
                setDateTime(today.year, today.month, today.day);
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#168e78] transition hover:bg-[#eaf8f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#168e78] dark:text-[#5be0bf] dark:hover:bg-white/5 dark:focus-visible:outline-[#5be0bf]"
            >
              Today
            </button>
            {selected ? (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#71827d] transition hover:bg-[#f2f8f6] hover:text-[#b42318] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#168e78] dark:text-white/55 dark:hover:bg-white/5 dark:hover:text-[#ffaaa8] dark:focus-visible:outline-[#5be0bf]"
              >
                Clear
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="rounded-lg bg-[#168e78] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f766e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168e78] dark:bg-[#4ed8b6] dark:text-[#09201e] dark:hover:bg-[#7ce9ce]"
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
