import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/work-lessons",
  title: "Work Lessons",
  description:
    "Read Alexis Nazareno’s reflections on workplace etiquette, adapting to new environments, and lessons from colleagues.",
});

export default function WorkLessonsLayout({ children }) {
  return children;
}
