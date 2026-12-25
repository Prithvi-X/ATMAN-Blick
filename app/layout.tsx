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
  title: "ATMAN-Blick — A cognitive mirror",
  description:
    "A lightweight, dark-mode cognitive mirror. Dump the noise; ATMAN hands back one sharp question. English, हिंदी, or Hinglish.",
  applicationName: "ATMAN-Blick",
  keywords: ["ATMAN", "cognitive mirror", "brain dump", "Sarvam AI", "withatman.in"],
  openGraph: {
    title: "ATMAN-Blick — A cognitive mirror",
    description:
      "Not a chatbot. A quiet surface that hands your own thoughts back to you — sharpened into one question worth sitting with.",
    url: "https://withatman.in",
    siteName: "ATMAN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ATMAN-Blick — A cognitive mirror",
    description:
      "Dump the noise. ATMAN hands back one sharp question. English, हिंदी, or Hinglish.",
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
