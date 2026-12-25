import type { Metadata, Viewport } from "next";
import { Anek_Kannada, Baloo_Tamma_2 } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Both families draw Kannada and Latin together, so mixed lines look like one voice.
const display = Baloo_Tamma_2({ subsets: ["kannada", "latin"], variable: "--display" });
const text = Anek_Kannada({ subsets: ["kannada", "latin"], variable: "--text" });

export const metadata: Metadata = {
  title: "Bargain with an auto driver in Kannada",
  description: "Speak Kannada, bring the fare down. A short voice game set on a Bengaluru street.",
};

export const viewport: Viewport = { themeColor: "#262b2a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
