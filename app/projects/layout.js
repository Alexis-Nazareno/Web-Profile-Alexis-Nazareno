import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/projects",
  title: "Projects",
  description:
    "Explore web development and integration projects by Alexis Nazareno, including the problems they solve and technologies used.",
});

export default function ProjectsLayout({ children }) {
  return children;
}
