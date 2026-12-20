"use client";

import { useState } from "react";
import { usePortfolio } from "../components/PortfolioProvider";
import PortfolioCard from "../components/PortfolioCard";
import CollectionHeader from "../components/CollectionHeader";
import CollectionPagination from "../components/CollectionPagination";
import { ProjectsSkeleton } from "../components/PortfolioSkeleton";
import ScrollToHash from "../components/ScrollToHash";
import useSearchItemPage from "../components/useSearchItemPage";

const PROJECTS_PER_PAGE = 3;

export default function ProjectsPage() {
  const { projects, loading } = usePortfolio();
  const [page, setPage] = useState(1);
  const projectEntries = projects.map((item) => ({ item }));
  useSearchItemPage(projectEntries, PROJECTS_PER_PAGE, setPage);
  const pageCount = Math.max(1, Math.ceil(projects.length / PROJECTS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageProjects = projects.slice(
    (currentPage - 1) * PROJECTS_PER_PAGE,
    currentPage * PROJECTS_PER_PAGE,
  );

  if (loading) return <ProjectsSkeleton />;

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
      <CollectionHeader
        eyebrow="Selected work"
        title="Projects built around real needs."
        description="A selection of product, web, and integration work. Each project reflects a different problem, team, and set of constraints."
        count={projects.length}
        countLabel={projects.length === 1 ? "project" : "projects"}
      />
      {projects.length ? (
        <section className="mt-10 sm:mt-12" aria-labelledby="projects-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#dce7e4] pb-6 dark:border-white/10">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#168e78] dark:text-[#5be0bf]">
                The collection
              </p>
              <h2
                id="projects-heading"
                className="mt-2 text-2xl font-semibold tracking-tight text-[#183037] dark:text-white"
              >
                My projects
              </h2>
            </div>
            <p className="text-sm text-[#65777a] dark:text-white/60">
              Showing {projects.length} {projects.length === 1 ? "project" : "projects"}
            </p>
          </div>
          <CollectionPagination
            itemCount={projects.length}
            currentPage={currentPage}
            pageSize={PROJECTS_PER_PAGE}
            itemLabel="projects"
            onPageChange={setPage}
          />
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {pageProjects.map((project) => (
              <PortfolioCard
                key={project.id}
                item={project}
                titleAs="h3"
                centerTitle
                flipDescription
              />
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-12 rounded-2xl border border-dashed border-[#b8ccc5] px-6 py-12 text-center text-[#65777a] dark:border-white/15 dark:text-white/60">
          Wala pang naka-publish na projects.
        </p>
      )}
      <ScrollToHash key={currentPage} />
    </div>
  );
}
