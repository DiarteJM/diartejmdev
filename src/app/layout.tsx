import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DiarteJM",
  description: "I build AI-enabled software and make it trustworthy.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
