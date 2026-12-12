"use client";

import { usePathname } from "next/navigation";
import PortfolioChatbot from "./PortfolioChatbot";

export default function PublicPortfolioChatbot() {
  const pathname = usePathname();
  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) return null;
  return <PortfolioChatbot mode="public" />;
}
