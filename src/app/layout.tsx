import type { Metadata, Viewport } from "next";
import { SiteShell } from "@/components/site-shell";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DiarteJM", template: "%s | DiarteJM" },
  description: "I build AI-enabled software and make it trustworthy.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
