import "./globals.css";

import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  weight: "100 900",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--jetbrains",
  weight: "100 800",
});
const anton = localFont({
  src: "../../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  variable: "--anton",
  weight: "400",
});

export const metadata: Metadata = {
  title: { default: "Tokomak | LLM Cost Optimizer", template: "%s | Tokomak" },
  description:
    "Estimate monthly LLM API costs and compare models, caching, batching and routing against your workload and quality requirements.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${mono.variable} ${anton.variable}`}
    >
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main className="flex-1" id="main">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
