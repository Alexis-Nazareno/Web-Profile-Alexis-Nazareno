import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/work-memories",
  title: "Work Memories",
  description:
    "Browse published celebrations, people, and memories from Alexis Nazareno’s work experience.",
});

export default function WorkMemoriesLayout({ children }) {
  return children;
}
