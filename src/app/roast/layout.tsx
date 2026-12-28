import type { ReactNode } from "react";
import type { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#140f0d",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
