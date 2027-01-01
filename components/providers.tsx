"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState } from "react";

/**
 * What every page sits inside. The client's made in state, as one made outside would be shared by everybody
 * the server's drawing a page for. This file's the same in every one of these apps.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // What's fetched only changes when the site does. Anything livelier says so itself
            staleTime: Infinity,
            retry: 1,
            refetchOnWindowFocus: false,
            // Tries without a connection too, so it can say it failed and not wait for ever
            networkMode: "always",
          },
          mutations: { networkMode: "always" },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      {/* Everything that moves asks here whether it should */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QueryClientProvider>
  );
}
