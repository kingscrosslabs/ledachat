import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";

import { GoogleTag } from "@adeli-chat/ui/analytics/google-tag";
import { Toaster } from "@adeli-chat/ui/components/sonner";
import { TooltipProvider } from "@adeli-chat/ui/components/tooltip";

import { CrispChat } from "@/components/support/crisp-chat";

import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "LedaChat", template: "%s · LedaChat" },
  description: "Open-source Instagram Comment to DM automations, built on the Adeli API.",
  // The app is behind sign-in; the marketing site is the page search engines should show.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        {/* Light by default (docs/design.md section 3). */}
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange storageKey="ledachat-theme">
          <TooltipProvider>
            {children}
            <Toaster position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
        <GoogleTag />
        <CrispChat />
      </body>
    </html>
  );
}
