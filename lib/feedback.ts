/** Letters in a note, at the most. */
export const MOST = 2000;

export type Note = { text: string; page: string };

/** What was sent, if it's a note at all. */
export function readNote(value: unknown): Note | null {
  const { text, page } = (value ?? {}) as Record<string, unknown>;
  if (typeof text !== "string" || !text.trim() || text.length > MOST) return null;
  return {
    text: text.trim(),
    page: typeof page === "string" && /^\/[a-z]{0,20}$/.test(page) ? page : "?",
  };
}
