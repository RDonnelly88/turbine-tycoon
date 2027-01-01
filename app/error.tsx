"use client";

import { Go, MAIN, PageHead } from "@/components/ui";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className={MAIN}>
      <PageHead
        title="Unplanned outage"
        help="This page tripped. Your company’s saved, and Ron’s fine."
      />
      <Go onClick={() => retry()}>Try again</Go>
    </main>
  );
}
