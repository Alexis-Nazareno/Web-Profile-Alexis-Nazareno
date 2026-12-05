"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePortfolio } from "./PortfolioProvider";
import DarkModeToggle from "./DarkModeToggle";
import PortfolioImage from "./PortfolioImage";
import { NavbarSkeleton } from "./PortfolioSkeleton";
import SiteSearchPanel from "./SiteSearchPanel";

const links = [
  ["About", "/about"],
  ["Projects", "/projects"],
  ["Training", "/achievements"],
];

const contactCtaClassName =
  "group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-full border border-[#a5f4dc]/80 bg-gradient-to-r from-[#69ebc4] via-[#4ed8b6] to-[#20b994] px-4 py-2 text-sm font-semibold text-[#062822] shadow-[0_6px_20px_rgba(46,195,154,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(46,195,154,0.4)] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a7f3d0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a171d] motion-reduce:transition-none";

function ContactCta({ className = "", onClick }) {
  return (
    <Link
      href="/contact"
      onClick={onClick}
      className={`${contactCtaClassName} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-1/3 top-[-70%] h-[240%] w-1/4 rotate-[25deg] bg-gradient-to-r from-transparent via-white/65 to-transparent opacity-0 transition-all duration-700 group-hover:left-[115%] group-hover:opacity-100 motion-reduce:transition-none"
      />
      <span className="relative z-10">Let&apos;s talk</span>
      <span className="relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#063b32]/10 transition-colors duration-200 group-hover:bg-[#063b32]/15">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.2A7.5 7.5 0 1 1 20 11.5Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"
            strokeLinecap="round"
            strokeWidth="2.4"
          />
        </svg>
      </span>
    </Link>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
    >
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path strokeLinecap="round" d="m16 16 4.5 4.5" />
    </svg>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const pathname = usePathname();
  const { home, loading } = usePortfolio();

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnOutsideClick = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  if (loading) return <NavbarSkeleton />;

  const initials = (home.name || "Portfolio")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const navLinks = links.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      onClick={() => setMenuOpen(false)}
      className="text-sm font-medium text-white/70 transition hover:text-[#5be0bf]"
    >
      {label}
    </Link>
  ));
  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-white/10 bg-[#0a171d]/95 text-white shadow-[0_8px_28px_rgba(4,17,22,0.12)]">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-[76px] max-w-6xl items-center justify-between gap-5 px-5 md:px-8"
      >
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3"
          onClick={() => setMenuOpen(false)}
        >
          <PortfolioImage
            url={home.photo?.url}
            alt={`${home.name} profile`}
            fallbackText={initials}
            fallbackClassName="text-sm font-bold tracking-wide text-[#67e1c2]"
            className="h-10 w-10 shrink-0 rounded-xl border border-[#4ed8b6]/50 transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-wide text-white">
              {home.name}
            </span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.24em] text-white/45">
              Personal portfolio
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          {navLinks}
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search the public site"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/70 transition hover:text-[#5be0bf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5be0bf]"
          >
            <SearchIcon />
            Search
          </button>
          <DarkModeToggle />
          <ContactCta />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <DarkModeToggle />
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search the public site"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-white transition hover:border-[#5be0bf]/50 hover:text-[#83e8cc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5be0bf]"
          >
            <SearchIcon />
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
            className={`mobile-menu-toggle grid h-11 w-11 place-items-center rounded-full border transition-[border-color,background-color,color,transform] duration-300 ease-in-out active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5be0bf] motion-reduce:transition-none ${menuOpen ? "border-[#5be0bf]/60 bg-[#5be0bf]/10 text-[#83e8cc]" : "border-white/15 text-white hover:border-[#5be0bf]/50 hover:text-[#83e8cc]"}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="relative z-10 h-6 w-6 overflow-visible"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <g
                className={`transition-transform duration-300 ease-in-out motion-reduce:transition-none ${menuOpen ? "rotate-45" : ""}`}
                style={{ transformBox: "view-box", transformOrigin: "center" }}
              >
                <path
                  className={`transition-transform duration-300 ease-in-out motion-reduce:transition-none ${menuOpen ? "translate-y-[5px]" : ""}`}
                  strokeLinecap="round"
                  d="M3.5 7h17"
                />
              </g>
              <path
                className={`origin-center transition-[transform,opacity] duration-200 ease-in-out motion-reduce:transition-none ${menuOpen ? "scale-x-0 opacity-0" : ""}`}
                strokeLinecap="round"
                d="M3.5 12h17"
              />
              <g
                className={`transition-transform duration-300 ease-in-out motion-reduce:transition-none ${menuOpen ? "-rotate-45" : ""}`}
                style={{ transformBox: "view-box", transformOrigin: "center" }}
              >
                <path
                  className={`transition-transform duration-300 ease-in-out motion-reduce:transition-none ${menuOpen ? "-translate-y-[5px]" : ""}`}
                  strokeLinecap="round"
                  d="M3.5 17h17"
                />
              </g>
            </svg>
          </button>
        </div>
      </nav>

      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={`mobile-navigation-panel fixed inset-x-0 bottom-0 top-[76px] z-[60] flex flex-col overflow-y-auto bg-[#0a171d] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 lg:hidden ${menuOpen ? "is-open" : ""}`}
      >
        <div className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center">
          <div className="-translate-y-6 flex flex-col items-center border-b border-white/10 pb-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#83ddc7]">Menu</p>
            <p className="mt-2 text-sm text-white/55">Choose a page</p>
          </div>
          <div className="mt-2 grid">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={`mobile-navigation-link group grid min-h-12 grid-cols-[96px_20px] items-center justify-center gap-2 border-b border-white/[0.07] px-1 text-xl font-semibold tracking-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5be0bf] motion-reduce:transition-none ${pathname === href ? "text-[#83e8cc]" : "text-white/80 hover:text-white"}`}
            >
              <span className="text-left">{label}</span>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5 text-[#79d9be] transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none">
                <path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          ))}
            <button
              type="button"
              onClick={openSearch}
              className="mobile-navigation-link group grid min-h-12 grid-cols-[96px_20px] items-center justify-center gap-2 border-b border-white/[0.07] px-1 text-xl font-semibold tracking-tight text-white/80 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5be0bf] motion-reduce:transition-none"
            >
              <span className="text-left">Search</span>
              <SearchIcon />
            </button>
          </div>
          <div className="mt-7 flex justify-center">
            <ContactCta className="mobile-contact-cta" onClick={() => setMenuOpen(false)} />
          </div>
        </div>
      </nav>
      {searchOpen && (
        <SiteSearchPanel onClose={() => setSearchOpen(false)} />
      )}
    </header>
  );
}
