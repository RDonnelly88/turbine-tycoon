import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Jost } from "next/font/google";
import { Glossary } from "@/components/rich";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PREPAINT } from "@/lib/preferences";
import "./globals.css";

const display = Jost({ subsets: ["latin"], weight: "700", variable: "--font-display-face" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-sans-face" });

export const metadata: Metadata = {
  title: { default: "Spark Spread", template: "%s · Spark Spread" },
  description: "A trading game set in the energy markets. Start with one wind farm, build a power company, and see if it gets through the winter.",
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
        <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <Glossary>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </Glossary>
      </body>
    </html>
  );
}
