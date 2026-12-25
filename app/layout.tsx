import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Kannada } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Draws Kannada and Latin together. The width axis gives the fare its signboard look.
const anek = Anek_Kannada({ subsets: ["kannada", "latin"], axes: ["wdth"], variable: "--anek" });
// The same hand for Hindi. Only downloaded once there is some on screen.
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--anek-devanagari", preload: false });

export const metadata: Metadata = {
  title: "Swalpa: get around Bengaluru in Kannada",
  description: "Speak Kannada, bring the fare down. A voice game set on a Bengaluru street.",
};

export const viewport: Viewport = { themeColor: "#fff1d9", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${anek.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
