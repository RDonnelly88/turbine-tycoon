import type { Source } from "@/lib/today";

/** Who said it, and when, for the figures that are real. */
export const Sources = ({ list }: { list: readonly Source[] }) => (
  <p className="mt-3 text-sm text-muted">
    {list.length > 1 ? "Sources: " : "Source: "}
    {list.map((s, i) => (
      <span key={s.href}>
        {i > 0 && "; "}
        <a
          href={s.href}
          target="_blank"
          rel="noopener"
          className="font-semibold underline underline-offset-2"
        >
          {s.name}
        </a>
      </span>
    ))}
    .
  </p>
);
