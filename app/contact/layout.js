import { createPageMetadata } from "../../lib/seoMetadata";

export const metadata = createPageMetadata({
  path: "/contact",
  title: "Contact",
  description:
    "Contact Alexis Nazareno about a project, opportunity, collaboration, or question.",
});

export default function ContactLayout({ children }) {
  return children;
}
