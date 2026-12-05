"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../../lib/firebase";
import { splitTrainingAndWorkAchievements } from "../../lib/workAchievements.mjs";
import {
  defaultAbout,
  defaultAchievements,
  defaultContact,
  defaultHome,
  defaultHighlights,
  defaultProjects,
} from "../../lib/portfolio";

const defaultBranding = { icon: null };

const portfolioSources = [
  "branding",
  "home",
  "about",
  "contact",
  "projects",
  "experience",
  "achievements",
  "highlights",
];

const PortfolioContext = createContext({
  branding: defaultBranding,
  home: defaultHome,
  about: defaultAbout,
  contact: defaultContact,
  projects: defaultProjects,
  experience: [],
  achievements: defaultAchievements,
  workAchievements: [],
  highlights: defaultHighlights,
  error: "",
  loading: false,
});

export function PortfolioProvider({ children }) {
  const [branding, setBranding] = useState(defaultBranding);
  const [home, setHome] = useState(defaultHome);
  const [about, setAbout] = useState(defaultAbout);
  const [contact, setContact] = useState(defaultContact);
  const [projects, setProjects] = useState(defaultProjects);
  const [experience, setExperience] = useState([]);
  const [achievements, setAchievements] = useState(defaultAchievements);
  const [workAchievements, setWorkAchievements] = useState([]);
  const [highlights, setHighlights] = useState(defaultHighlights);
  const [errors, setErrors] = useState({});
  const [pendingSources, setPendingSources] = useState(
    () => new Set(isFirebaseConfigured ? portfolioSources : []),
  );
  const loading = pendingSources.size > 0;
  const error = Object.values(errors).join(" ");

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const markSourceSettled = (source) => {
      setPendingSources((current) => {
        if (!current.has(source)) return current;
        const next = new Set(current);
        next.delete(source);
        return next;
      });
    };
    const reportError = (source) => (snapshotError) => {
      console.error(`Could not load published ${source}:`, snapshotError);
      setErrors((current) => ({
        ...current,
        [source]: "Live portfolio content could not be loaded.",
      }));
      markSourceSettled(source);
    };
    const clearError = (source) => {
      setErrors((current) => {
        if (!current[source]) return current;
        const next = { ...current };
        delete next[source];
        return next;
      });
    };

    const unsubscribeBranding = onSnapshot(
      doc(db, "publicContent", "branding"),
      (snapshot) => {
        const icon = snapshot.exists() ? snapshot.data().icon : null;
        setBranding({
          icon:
            icon && typeof icon.url === "string" && icon.url.trim()
              ? icon
              : null,
        });
        clearError("branding");
        markSourceSettled("branding");
      },
      reportError("branding"),
    );
    const unsubscribeHome = onSnapshot(
      doc(db, "publicContent", "home"),
      (snapshot) => {
        if (snapshot.exists()) {
          setHome({ ...defaultHome, ...snapshot.data() });
        }
        clearError("home");
        markSourceSettled("home");
      },
      reportError("home"),
    );
    const unsubscribeAbout = onSnapshot(
      doc(db, "publicContent", "about"),
      (snapshot) => {
        if (snapshot.exists()) setAbout({ ...defaultAbout, ...snapshot.data() });
        clearError("about");
        markSourceSettled("about");
      },
      reportError("about"),
    );
    const unsubscribeContact = onSnapshot(
      doc(db, "publicContent", "contact"),
      (snapshot) => {
        if (snapshot.exists()) {
          const safeContact = { ...snapshot.data() };
          delete safeContact.phone;
          delete safeContact.address;
          delete safeContact.fullAddress;
          delete safeContact.streetAddress;
          setContact({ ...defaultContact, ...safeContact });
        }
        clearError("contact");
        markSourceSettled("contact");
      },
      reportError("contact"),
    );
    const unsubscribeProjects = onSnapshot(
      query(collection(db, "publicProjects"), orderBy("order")),
      (snapshot) => {
        setProjects(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        clearError("projects");
        markSourceSettled("projects");
      },
      reportError("projects"),
    );
    const unsubscribeAchievements = onSnapshot(
      query(collection(db, "publicAchievements"), orderBy("order")),
      (snapshot) => {
        const { training, workAchievements: workItems } = splitTrainingAndWorkAchievements(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
        );
        setAchievements(training);
        setWorkAchievements(workItems);
        clearError("achievements");
        markSourceSettled("achievements");
      },
      reportError("achievements"),
    );
    const unsubscribeExperience = onSnapshot(
      query(collection(db, "publicExperience"), orderBy("order")),
      (snapshot) => {
        setExperience(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
        );
        clearError("experience");
        markSourceSettled("experience");
      },
      reportError("experience"),
    );
    const unsubscribeHighlights = onSnapshot(
      query(collection(db, "publicHighlights"), orderBy("order")),
      (snapshot) => {
        setHighlights(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
        );
        clearError("highlights");
        markSourceSettled("highlights");
      },
      reportError("highlights"),
    );

    return () => {
      unsubscribeBranding();
      unsubscribeHome();
      unsubscribeAbout();
      unsubscribeContact();
      unsubscribeProjects();
      unsubscribeAchievements();
      unsubscribeExperience();
      unsubscribeHighlights();
    };
  }, []);

  const faviconUrl = branding.icon?.url || "/icon.png";
  const faviconType = branding.icon?.contentType || "image/png";

  useEffect(() => {
    const iconLinks = Array.from(
      document.querySelectorAll('link[rel~="icon"]'),
    );
    if (!iconLinks.length) {
      const iconLink = document.createElement("link");
      iconLink.rel = "icon";
      document.head.appendChild(iconLink);
      iconLinks.push(iconLink);
    }

    iconLinks.forEach((iconLink) => {
      iconLink.href = faviconUrl;
      iconLink.type = faviconType;
    });
  }, [faviconUrl, faviconType]);

  return (
    <PortfolioContext.Provider
      value={{
        branding,
        home,
        about,
        contact,
        projects,
        experience,
        achievements,
        workAchievements,
        highlights,
        error,
        loading,
      }}
    >
      {error && (
        <p
          role="status"
          className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900"
        >
          {error}
        </p>
      )}
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}
