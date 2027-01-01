import { usePathname } from "next/navigation";
import { useEffect, type ComponentType } from "react";
import { createRoot } from "react-dom/client";

import { About } from "@/components/about";
import { Drills } from "@/components/drills";
import { Floor } from "@/components/floor";
import { Home } from "@/components/home";
import { Learn } from "@/components/learn";
import { Play } from "@/components/play/play";
import { Practice } from "@/components/practice";
import { Providers } from "@/components/providers";
import { Glossary } from "@/components/rich";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Terms } from "@/components/terms";
import { Why } from "@/components/why";

const PAGES: Record<string, ComponentType> = {
  "/": Home,
  "/play": Play,
  "/learn": Learn,
  "/why": Why,
  "/practice": Practice,
  "/floor": Floor,
  "/drills": Drills,
  "/terms": Terms,
  "/about": About,
};

function App() {
  const path = usePathname();
  const Page = PAGES[path] ?? Home;
  // In braces: newer browsers return a promise from scrollTo, and React would call it as a clean-up
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  return (
    <Glossary>
      <SiteHeader />
      <div className="flex-1">
        <Page />
      </div>
      <SiteFooter />
    </Glossary>
  );
}

createRoot(document.querySelector("#app")!).render(
  <Providers>
    <App />
  </Providers>,
);
