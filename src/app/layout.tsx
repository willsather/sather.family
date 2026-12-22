import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { GeistSerif } from "geist/font/serif";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "Sather Family Tree",
  description:
    "The Sather & Koopman family archive — interactive fan chart, historical documents, stories, timeline, and migration map.",
  icons: [{ rel: "icon", url: "/favicon.svg", type: "image/svg+xml" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF9F5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistSerif.variable} ${GeistMono.variable}`}
    >
      <body className="bg-parchment-100 font-sans text-ink antialiased selection:bg-parchment-300 selection:text-ink">
        {children}
      </body>
    </html>
  );
}
