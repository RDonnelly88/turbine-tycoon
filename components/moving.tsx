"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { SETTLE } from "@/lib/motion";

/** Something that's just been said or shown, coming to rest. */
export const Landing = ({ children, className }: { children: ReactNode; className?: string }) => (
  <motion.div
    initial={{ y: 10, scale: 0.97 }}
    animate={{ y: 0, scale: 1 }}
    transition={SETTLE}
    className={className}
  >
    {children}
  </motion.div>
);

/** The filled part of a bar, which moves when its share does. */
export const Fill = ({ share, className }: { share: number; className: string }) => (
  <motion.div
    initial={false}
    animate={{ width: `${Math.min(1, Math.max(0, share)) * 100}%` }}
    transition={SETTLE}
    className={cn("h-full max-w-full rounded-full", className)}
  />
);
