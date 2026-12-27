import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Kannada, Anek_Malayalam, Anek_Tamil, Anek_Telugu, Fraunces, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { RELOAD_IF_BROKEN } from "../lib/reload.ts";
import "./globals.css";

// One hand for all the Indian scripts. Each is only downloaded once there is some on screen.
const anek = Anek_Kannada({ subsets: ["kannada"], variable: "--anek", preload: false });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--anek-devanagari", preload: false });
const tamil = Anek_Tamil({ subsets: ["tamil"], variable: "--anek-tamil", preload: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], variable: "--anek-telugu", preload: false });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], variable: "--anek-malayalam", preload: false });
// Anything in English letters: headings and the line to say in one, and everything else in the other.
const fraunces = Fraunces({ subsets: ["latin"], weight: "700", variable: "--fraunces" });
const nunito = Nunito({ subsets: ["latin"], variable: "--nunito" });
const fonts = [nunito, fraunces, anek, devanagari, tamil, telugu, malayalam].map(({ variable }) => variable).join(" ");

export const metadata: Metadata = {
  title: "Swalpa: get around Bengaluru in Kannada",
  description: "Speak Kannada, bring the fare down. A voice game set on a Bengaluru street.",
};

export const viewport: Viewport = { themeColor: "#15233a", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RELOAD_IF_BROKEN }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
