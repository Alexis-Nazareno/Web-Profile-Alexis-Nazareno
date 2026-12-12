// import "./globals.css";
// import Navbar from "./components/Navbar";
// import Footer from "./components/Footer";
// import PageTransitionWrapper from "./components/PageTransitionWrapper";

// export const metadata = {
//   title: "My Portfolio",
//   description: "Built with Next.js and Tailwind CSS",
// };

// export default function RootLayout({ children }) {
//   return (
//     <html lang="en">
//       <body className="bg-gray-100 min-h-screen flex flex-col">
//         <Navbar />
//         <PageTransitionWrapper>
//           <div className="flex-grow">{children}</div>
//         </PageTransitionWrapper>
//         <Footer />{" "}
//       </body>
//     </html>
//   );
// }

// 2nd option with dark mode toggle

// import "./globals.css";
// import Navbar from "./components/Navbar";
// import Footer from "./components/Footer";

// export const metadata = {
//   title: "My Portfolio",
//   description: "Shared layout",
// };

// export default function RootLayout({ children }) {
//   return (
//     <html lang="en">
//       <body className="flex flex-col min-h-screen">
//         <Navbar />
//         <div className="flex-grow">{children}</div>
//         <Footer />
//       </body>
//     </html>
//   );
// }

//3rd option with dark mode toggle

import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import PublicPortfolioChatbot from "./components/PublicPortfolioChatbot";
import { PortfolioProvider } from "./components/PortfolioProvider";
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SOCIAL_IMAGE,
} from "../lib/seoMetadata";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: "%s | Alexis Nazareno",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    locale: "en_PH",
    type: "website",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    images: [SOCIAL_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#f7faf9] text-[#122126] dark:bg-[#09171d] dark:text-[#eef5f3]">
        <PortfolioProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
          <PublicPortfolioChatbot />
        </PortfolioProvider>
      </body>
    </html>
  );
}
