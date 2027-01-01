import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Jost } from "next/font/google";

import { Providers } from "@/components/providers";
import { Glossary } from "@/components/rich";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HANDOVER } from "@/lib/moved";
import { PREPAINT } from "@/lib/preferences";
import { SITE } from "@/lib/site";

import "./globals.css";

const display = Jost({ subsets: ["latin"], weight: "700", variable: "--font-display-face" });
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-sans-face",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: "Turbine Tycoon",
  title: { default: "Turbine Tycoon", template: "%s · Turbine Tycoon" },
};

export const viewport: Viewport = { themeColor: "#093c43" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={`${display.variable} ${sans.variable}`}
      // The inline script sets the player's theme before React arrives
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: HANDOVER }} />
        <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <Providers>
          <Glossary>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </Glossary>
        </Providers>
        {/* Counts visits. There's nothing to count them with anywhere else */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
