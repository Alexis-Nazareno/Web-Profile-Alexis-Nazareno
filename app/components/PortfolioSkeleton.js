export function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-[#dce7e4] motion-safe:animate-pulse dark:bg-white/10 ${className}`}
    />
  );
}

function PageSkeleton({ children }) {
  return (
    <div
      role="status"
      aria-label="Loading page content"
      aria-busy="true"
    >
      <span className="sr-only">Loading page content...</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function PageHeadingSkeleton() {
  return (
    <div>
      <SkeletonBlock className="h-3 w-36" />
      <SkeletonBlock className="mt-4 h-10 w-3/4 max-w-xl" />
      <SkeletonBlock className="mt-4 h-4 w-full max-w-2xl" />
      <SkeletonBlock className="mt-2 h-4 w-4/5 max-w-xl" />
    </div>
  );
}

function SectionHeadingSkeleton() {
  return (
    <div className="max-w-2xl">
      <SkeletonBlock className="h-3 w-28" />
      <SkeletonBlock className="mt-4 h-8 w-4/5 sm:h-10" />
      <SkeletonBlock className="mt-4 h-4 w-full" />
      <SkeletonBlock className="mt-2 h-4 w-5/6" />
    </div>
  );
}

function ProjectCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#dce7e4] bg-white p-5 dark:border-white/10 dark:bg-[#102127]">
      <SkeletonBlock className="aspect-[16/10] w-full rounded-xl" />
      <SkeletonBlock className="mt-5 h-5 w-3/4" />
      <SkeletonBlock className="mt-3 h-3 w-full" />
      <SkeletonBlock className="mt-2 h-3 w-5/6" />
      <SkeletonBlock className="mt-5 h-3 w-2/5" />
    </div>
  );
}

function TrainingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#dce7e4] bg-white dark:border-white/10 dark:bg-[#102127]">
      <SkeletonBlock className="aspect-[16/10] w-full rounded-none" />
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <SkeletonBlock className="h-3 w-2/5" />
          <SkeletonBlock className="h-5 w-20 rounded-full" />
        </div>
        <SkeletonBlock className="mx-auto mt-5 h-5 w-4/5" />
        <SkeletonBlock className="mx-auto mt-3 h-3 w-full" />
        <SkeletonBlock className="mx-auto mt-2 h-3 w-5/6" />
      </div>
    </div>
  );
}

function CollectionControlsSkeleton() {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((item) => (
          <SkeletonBlock key={item} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between rounded-xl border border-[#dce7e4] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#102127]">
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-4 w-32" />
      </div>
    </>
  );
}

export function NavbarSkeleton() {
  return (
    <header
      aria-hidden="true"
      className="sticky top-0 z-50 border-b border-white/10 bg-[#0a171d]/95 text-white shadow-[0_8px_28px_rgba(4,17,22,0.12)]"
    >
      <nav className="mx-auto flex min-h-[76px] max-w-6xl items-center justify-between gap-5 px-5 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <SkeletonBlock className="h-10 w-10 shrink-0 rounded-xl border border-[#4ed8b6]/30 bg-white/10 dark:bg-white/10" />
          <div className="min-w-0">
            <SkeletonBlock className="h-3 w-32 max-w-full bg-white/15 dark:bg-white/15" />
            <SkeletonBlock className="mt-2 h-2 w-24 bg-white/10 dark:bg-white/10" />
          </div>
        </div>
        <div className="hidden items-center gap-8 lg:flex">
          {[0, 1, 2, 3].map((item) => (
            <SkeletonBlock
              key={item}
              className={`h-3 bg-white/10 dark:bg-white/10 ${
                ["w-10", "w-14", "w-12", "w-12"][item]
              }`}
            />
          ))}
          <SkeletonBlock className="h-10 w-10 rounded-full border border-white/10 bg-white/5 dark:bg-white/5" />
          <SkeletonBlock className="h-11 w-28 rounded-full bg-[#4ed8b6]/15 dark:bg-[#4ed8b6]/15" />
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <SkeletonBlock className="h-10 w-10 rounded-full border border-white/10 bg-white/5 dark:bg-white/5" />
          <SkeletonBlock className="h-11 w-11 rounded-full border border-white/10 bg-white/5 dark:bg-white/5" />
          <SkeletonBlock className="h-11 w-11 rounded-full border border-white/10 bg-white/5 dark:bg-white/5" />
        </div>
      </nav>
    </header>
  );
}

export function FooterSkeleton() {
  return (
    <footer
      aria-hidden="true"
      className="bg-[#0a171d] px-5 pb-8 pt-16 text-white md:px-8 md:pt-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 border-b border-white/10 pb-12 lg:grid-cols-[1.05fr_0.65fr_1.15fr]">
          <div>
            <SkeletonBlock className="h-3 w-36 bg-white/10 dark:bg-white/10" />
            <SkeletonBlock className="mt-5 h-8 w-full max-w-sm bg-white/15 dark:bg-white/15" />
            <SkeletonBlock className="mt-2 h-8 w-4/5 max-w-sm bg-white/15 dark:bg-white/15" />
            <SkeletonBlock className="mt-5 h-4 w-full max-w-sm bg-white/10 dark:bg-white/10" />
            <SkeletonBlock className="mt-2 h-4 w-5/6 max-w-sm bg-white/10 dark:bg-white/10" />
            <SkeletonBlock className="mt-2 h-4 w-4/5 max-w-sm bg-white/10 dark:bg-white/10" />
            <div className="mt-7 border-l-2 border-[#5be0bf]/30 pl-4">
              <SkeletonBlock className="h-3 w-28 bg-white/10 dark:bg-white/10" />
              <SkeletonBlock className="mt-3 h-4 w-full max-w-xs bg-white/10 dark:bg-white/10" />
              <SkeletonBlock className="mt-2 h-4 w-4/5 max-w-xs bg-white/10 dark:bg-white/10" />
            </div>
          </div>

          <div>
            <SkeletonBlock className="mb-6 h-3 w-24 bg-white/10 dark:bg-white/10" />
            <div className="grid gap-4">
              {[0, 1, 2].map((item) => (
                <SkeletonBlock
                  key={item}
                  className="h-4 w-28 bg-white/10 dark:bg-white/10"
                />
              ))}
            </div>
            <SkeletonBlock className="mb-3 mt-8 h-3 w-20 bg-white/10 dark:bg-white/10" />
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <SkeletonBlock
                  key={item}
                  className="h-10 w-10 rounded-md bg-white/10 dark:bg-white/10"
                />
              ))}
            </div>
          </div>

          <div>
            <SkeletonBlock className="mb-5 h-3 w-36 bg-white/10 dark:bg-white/10" />
            <SkeletonBlock className="h-48 w-full rounded-2xl border border-white/10 bg-white/5 dark:bg-white/5" />
            <div className="mt-4 grid grid-cols-[2.5rem_minmax(0,1fr)_3rem] items-center gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <SkeletonBlock className="h-10 w-10 rounded-full bg-white/10 dark:bg-white/10" />
              <div>
                <SkeletonBlock className="mx-auto h-3 w-28 bg-white/10 dark:bg-white/10" />
                <SkeletonBlock className="mx-auto mt-2 h-4 w-24 bg-white/15 dark:bg-white/15" />
              </div>
              <SkeletonBlock className="h-6 w-12 rounded-sm bg-white/10 dark:bg-white/10" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <SkeletonBlock className="h-3 w-48 bg-white/10 dark:bg-white/10" />
          <SkeletonBlock className="h-3 w-32 bg-white/10 dark:bg-white/10" />
        </div>
      </div>
    </footer>
  );
}

export function HomeSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:items-center md:gap-14 md:px-8 md:py-24 lg:grid-cols-[1.08fr_0.92fr]">
        <div>
          <SkeletonBlock className="h-3 w-40" />
          <SkeletonBlock className="mt-10 h-4 w-20" />
          <SkeletonBlock className="mt-4 h-12 w-4/5 sm:h-16" />
          <SkeletonBlock className="mt-6 h-6 w-2/5" />
          <SkeletonBlock className="mt-4 h-4 w-full max-w-xl" />
          <SkeletonBlock className="mt-2 h-4 w-4/5 max-w-xl" />
          <div className="mt-8 flex gap-3">
            <SkeletonBlock className="h-12 w-36 rounded-full" />
            <SkeletonBlock className="h-12 w-32 rounded-full" />
          </div>
        </div>
        <SkeletonBlock className="order-first mx-auto aspect-[4/4.7] w-full max-w-[27rem] rounded-[2rem] sm:order-none" />
      </section>

      <section className="border-y border-[#e3ece8] dark:border-white/10">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[#e3ece8] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 md:px-8 dark:divide-white/10">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="flex min-h-24 items-center justify-center gap-4 px-4 py-5 sm:px-7 sm:py-6"
            >
              <SkeletonBlock className="h-9 w-12" />
              <SkeletonBlock className="h-4 w-28" />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#f3f8f6] py-16 dark:bg-[#09171d] md:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="mx-auto max-w-2xl">
            <SkeletonBlock className="mx-auto h-3 w-32" />
            <SkeletonBlock className="mx-auto mt-5 h-10 w-3/4" />
            <SkeletonBlock className="mx-auto mt-4 h-4 w-full" />
            <SkeletonBlock className="mx-auto mt-2 h-4 w-4/5" />
          </div>
          <div className="mt-10 grid gap-5">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="grid gap-5 rounded-3xl border border-[#dce7e4] bg-white p-5 dark:border-white/10 dark:bg-[#102127] md:grid-cols-[1fr_0.8fr] md:p-7"
              >
                <SkeletonBlock className="aspect-[16/9] w-full rounded-2xl" />
                <div className="space-y-4 py-2">
                  <SkeletonBlock className="h-3 w-1/3" />
                  <SkeletonBlock className="h-7 w-4/5" />
                  <SkeletonBlock className="h-4 w-full" />
                  <SkeletonBlock className="h-4 w-5/6" />
                  <SkeletonBlock className="mt-8 h-10 w-32 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#edf4f1] py-20 dark:bg-[#0d1d23] md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <SectionHeadingSkeleton />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <ProjectCardSkeleton key={item} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <SectionHeadingSkeleton />
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="min-h-[18rem] rounded-3xl border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127]"
            >
              <div className="flex items-center justify-between gap-3">
                <SkeletonBlock className="h-11 w-11 rounded-2xl" />
                <SkeletonBlock className="h-6 w-24 rounded-full" />
              </div>
              <SkeletonBlock className="mt-7 h-6 w-4/5" />
              <SkeletonBlock className="mt-3 h-4 w-3/5" />
              <SkeletonBlock className="mt-7 h-px w-full" />
              <SkeletonBlock className="mt-5 h-3 w-full" />
              <SkeletonBlock className="mt-2 h-3 w-5/6" />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-20 dark:bg-[#0d1d23] md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <SectionHeadingSkeleton />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <TrainingCardSkeleton key={item} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#edf4f1] py-20 dark:bg-[#0d1d23] md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <SectionHeadingSkeleton />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-64 rounded-2xl border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127]"
              >
                <SkeletonBlock className="h-4 w-2/5" />
                <SkeletonBlock className="mt-6 h-4 w-full" />
                <SkeletonBlock className="mt-3 h-4 w-5/6" />
                <SkeletonBlock className="mt-3 h-4 w-4/5" />
                <SkeletonBlock className="mt-8 h-3 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#dce7e4] bg-white py-20 dark:border-white/10 dark:bg-[#122a30] md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <SectionHeadingSkeleton />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="min-h-56 rounded-2xl border border-[#dce7e4] bg-[#f7faf9] p-6 dark:border-white/10 dark:bg-[#102127] sm:p-8"
              >
                <SkeletonBlock className="h-3 w-24" />
                <SkeletonBlock className="mt-5 h-7 w-4/5" />
                <SkeletonBlock className="mt-4 h-4 w-full" />
                <SkeletonBlock className="mt-2 h-4 w-5/6" />
                <SkeletonBlock className="mt-8 h-4 w-32" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageSkeleton>
  );
}

export function ProjectsSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <ProjectCardSkeleton key={item} />
          ))}
        </div>
      </section>
    </PageSkeleton>
  );
}

export function AchievementsSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <section className="mt-10 space-y-5 sm:mt-12">
          <div className="mb-6">
            <SkeletonBlock className="h-6 w-64 max-w-full" />
            <SkeletonBlock className="mt-3 h-4 w-80 max-w-full" />
          </div>
          <CollectionControlsSkeleton />
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <TrainingCardSkeleton key={item} />
            ))}
          </div>
        </section>
      </section>
    </PageSkeleton>
  );
}

export function WorkAchievementsSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <section className="mt-10 space-y-5 sm:mt-12">
          <div className="mb-6">
            <SkeletonBlock className="h-6 w-48 max-w-full" />
            <SkeletonBlock className="mt-3 h-4 w-72 max-w-full" />
          </div>
          <CollectionControlsSkeleton />
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="min-h-64 rounded-2xl border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127] sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <SkeletonBlock className="h-3 w-2/5" />
                  <SkeletonBlock className="h-5 w-20 rounded-full" />
                </div>
                <SkeletonBlock className="mt-5 h-6 w-4/5" />
                <SkeletonBlock className="mt-3 h-4 w-full" />
                <SkeletonBlock className="mt-2 h-4 w-5/6" />
                <SkeletonBlock className="mt-7 h-10 w-36 rounded-xl" />
              </div>
            ))}
          </div>
        </section>
      </section>
    </PageSkeleton>
  );
}

export function WorkLessonsSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <section className="mt-10 space-y-5 sm:mt-12">
          <div className="mb-6">
            <SkeletonBlock className="h-6 w-56 max-w-full" />
            <SkeletonBlock className="mt-3 h-4 w-80 max-w-full" />
          </div>
          <CollectionControlsSkeleton />
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="min-h-56 rounded-2xl border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127] sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <SkeletonBlock className="h-4 w-2/5" />
                  <SkeletonBlock className="h-3 w-8" />
                </div>
                <SkeletonBlock className="mt-4 h-6 w-4/5" />
                <SkeletonBlock className="mt-4 h-4 w-full" />
                <SkeletonBlock className="mt-2 h-4 w-full" />
                <SkeletonBlock className="mt-2 h-4 w-5/6" />
              </div>
            ))}
          </div>
        </section>
      </section>
    </PageSkeleton>
  );
}

export function WorkMemoriesSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <div className="mt-12 space-y-14">
          {[0, 1].map((company) => (
            <section key={company}>
              <div className="mb-6 border-b border-[#dce7e4] pb-4 dark:border-white/10">
                <SkeletonBlock className="h-3 w-28" />
                <SkeletonBlock className="mt-3 h-7 w-48" />
              </div>
              <div className="grid gap-6">
                {[0, 1].map((album) => (
                  <article
                    key={album}
                    className="rounded-2xl border border-[#dce7e4] bg-white p-5 dark:border-white/10 dark:bg-[#102127] sm:p-7"
                  >
                    <SkeletonBlock className="h-3 w-28" />
                    <SkeletonBlock className="mt-3 h-6 w-3/5" />
                    <SkeletonBlock className="mt-4 h-4 w-full" />
                    <SkeletonBlock className="mt-2 h-4 w-4/5" />
                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[0, 1, 2, 3].map((image) => (
                        <SkeletonBlock
                          key={image}
                          className="aspect-[4/3] rounded-xl"
                        />
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>
    </PageSkeleton>
  );
}

export function AboutSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <PageHeadingSkeleton />
        <div className="mt-12">
          <div className="mb-5 flex items-center gap-4">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-px flex-1" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="min-h-36 rounded-2xl border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127]"
              >
                <SkeletonBlock className="h-3 w-8" />
                <SkeletonBlock className="mt-5 h-4 w-full" />
                <SkeletonBlock className="mt-2 h-4 w-5/6" />
                <SkeletonBlock className="mt-2 h-4 w-4/5" />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 rounded-[1.5rem] border border-[#dce7e4] bg-white p-6 dark:border-white/10 dark:bg-[#102127] sm:p-9">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <SkeletonBlock key={item} className="aspect-[2/3] rounded-2xl" />
            ))}
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <SkeletonBlock key={item} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="mt-8 rounded-[1.5rem] bg-[#102a30] p-6 sm:p-9">
          <SkeletonBlock className="h-3 w-28 bg-white/10 dark:bg-white/10" />
          <SkeletonBlock className="mt-5 h-7 w-4/5 bg-white/15 dark:bg-white/15" />
          <div className="mt-7 flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
              <SkeletonBlock
                key={item}
                className="h-8 w-20 rounded-full bg-white/10 dark:bg-white/10"
              />
            ))}
          </div>
        </div>
        <div className="mt-20">
          <PageHeadingSkeleton />
          <div className="mt-10 space-y-8 border-l border-[#b8d9cf] pl-7 dark:border-white/15 sm:pl-10">
            {[0, 1, 2].map((item) => (
              <div key={item}>
                <SkeletonBlock className="h-5 w-2/5" />
                <SkeletonBlock className="mt-3 h-3 w-1/4" />
                <SkeletonBlock className="mt-5 h-3 w-full max-w-3xl" />
                <SkeletonBlock className="mt-2 h-3 w-5/6 max-w-3xl" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageSkeleton>
  );
}

export function ContactSkeleton() {
  return (
    <PageSkeleton>
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <PageHeadingSkeleton />
          <div className="mt-8 rounded-2xl border border-[#dce7e4] bg-white p-5 dark:border-white/10 dark:bg-[#102127] sm:p-6">
            <SkeletonBlock className="h-3 w-28" />
            <SkeletonBlock className="mt-4 h-5 w-3/4" />
            <SkeletonBlock className="mt-3 h-4 w-full" />
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="mt-4 rounded-xl border border-[#e5eeea] p-4 dark:border-white/10"
              >
                <SkeletonBlock className="h-4 w-2/3" />
                <SkeletonBlock className="mt-3 h-3 w-full" />
                <SkeletonBlock className="mt-2 h-3 w-5/6" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-[#dce7e4] bg-white p-5 dark:border-white/10 dark:bg-[#102127] sm:p-6">
          <div>
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="mt-3 h-4 w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <SkeletonBlock key={item} className="h-[4.5rem] rounded-xl" />
            ))}
          </div>
          {[0, 1, 2].map((item) => (
            <SkeletonBlock key={item} className="h-[4.5rem] rounded-xl" />
          ))}
          <SkeletonBlock className="h-32 rounded-xl" />
          <SkeletonBlock className="h-36 rounded-xl" />
          <SkeletonBlock className="h-12 w-40 rounded-full" />
        </div>
      </section>
    </PageSkeleton>
  );
}
