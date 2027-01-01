<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Data and movement

Every one of these apps does these the same way.

- **Data is React Query's.** The client's made in `components/providers.tsx`. Every query and mutation is a hook in `lib/queries.ts`, and the requests themselves are in `lib/api.ts`. Components never call `fetch`, which the linter checks, and never keep their own loading or failed state for something they asked for.
- **Movement is Motion's**, from `motion/react`: anything that comes, goes, slides or changes. Use the transitions in `lib/motion.ts` before writing another.
- **CSS keeps only what never stops**, like something spinning in the background, and small hover and press effects.
- **Everything respects reduced motion.** `MotionConfig` in `components/providers.tsx` does it for Motion. It drops movement and keeps fades, so anything that should be skipped altogether asks `useReducedMotion()`.
