export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://web-profile-alexis-nazareno.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "Alexis Nazareno | Portfolio";
export const DEFAULT_DESCRIPTION =
  "Explore Alexis Nazareno’s web development portfolio, projects, experience, skills, training, and contact information.";

export const SOCIAL_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Alexis Nazareno and his personal portfolio",
};

export function createPageMetadata({ path, title, description }) {
  const shareTitle = `${title} | Alexis Nazareno`;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: shareTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_PH",
      type: "website",
      images: [SOCIAL_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [SOCIAL_IMAGE],
    },
  };
}
