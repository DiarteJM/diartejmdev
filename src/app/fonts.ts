import localFont from "next/font/local";

// The font files come from npm packages and are served from this site, so no page
// makes a request to a font service.

/** Names in capitals: the header and, later, the name lockup. */
const cinzel = localFont({
  src: "../../node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2",
  weight: "700",
  variable: "--font-cinzel",
  adjustFontFallback: "Times New Roman",
});

/** Headings, labels and navigation. */
const spaceGrotesk = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-space-grotesk",
});

/** Running text. */
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
});

export const fontVariables = [cinzel, spaceGrotesk, inter]
  .map(({ variable }) => variable)
  .join(" ");
