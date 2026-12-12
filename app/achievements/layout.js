import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/achievements",
  title: "Training & Certifications",
  description:
    "Browse courses and certifications Alexis Nazareno has completed to grow as a software engineer and build better solutions.",
});

export default function AchievementsLayout({ children }) {
  return children;
}
