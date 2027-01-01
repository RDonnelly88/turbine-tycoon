import { put } from "@vercel/blob";

import { MOST, readNote } from "@/lib/feedback";

/* Notes from players. Each is a text file in a private store, with nothing about who sent it. */

/** Enough for a busy day, and little enough that nobody can fill the store in an afternoon. Each copy of the server counts its own. */
const AN_HOUR = 40;
let hour = 0;
let taken = 0;
function room() {
  const now = Math.floor(Date.now() / 3_600_000);
  if (now !== hour) [hour, taken] = [now, 0];
  return ++taken <= AN_HOUR;
}

const say = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  // Only from the site's own pages
  const from = request.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== request.headers.get("host")) {
    return say(403);
  }
  if (Number(request.headers.get("content-length") ?? 0) > MOST * 8) return say(413);
  const note = readNote(await request.json().catch(() => null));
  if (!note) return say(400);
  if (!room()) return say(429);
  try {
    const when = new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".");
    await put(`${when}.txt`, `${note.text}\n\n(from ${note.page})\n`, {
      access: "private",
      addRandomSuffix: true,
      contentType: "text/plain; charset=utf-8",
    });
    return say(204);
  } catch (error) {
    console.error("A note couldn’t be kept", error);
    return say(503);
  }
}
