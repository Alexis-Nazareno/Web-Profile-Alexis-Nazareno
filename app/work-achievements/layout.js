import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/work-achievements",
  title: "Work Achievements",
  description:
    "Explore published work achievements and professional milestones from Alexis Nazareno’s career.",
});

export default function WorkAchievementsLayout({ children }) {
  return children;
}
