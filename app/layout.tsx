import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://withatman.in"),
  title: "ATMAN-Blick — Daily cognitive companion",
  description:
    "A local-first daily cognitive mirror with an execution engine. Dump the noise; ATMAN senses the layer, remembers the pattern, and turns reflection into approved drafts, focus sprints, goals, and ideas. 10 Indian languages + English/Hinglish.",
  applicationName: "ATMAN-Blick",
  keywords: [
    "ATMAN",
    "cognitive mirror",
    "brain dump",
    "Brain Atlas",
    "Sarvam AI",
    "withatman.in",
  ],
  openGraph: {
    title: "ATMAN-Blick — Daily cognitive companion",
    description:
      "Dump the day. ATMAN senses the layer, remembers the pattern, and hands back one grounded question — not a lecture, not a to-do list.",
    url: "https://withatman.in",
    siteName: "ATMAN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ATMAN-Blick — Daily cognitive companion",
    description:
      "A local-first cognitive mirror. 10 Indian languages + English/Hinglish. One grounded question.",
  },
};

export const viewport: Viewport = {
  themeColor: "#080807",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
