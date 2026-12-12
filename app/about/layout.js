import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/about",
  title: "About",
  description:
    "Learn about Alexis Nazareno’s background, skills, experience, and professional journey in web development.",
});

export default function AboutLayout({ children }) {
  return children;
}
