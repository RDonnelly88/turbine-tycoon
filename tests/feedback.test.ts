import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOST, readNote } from "@/lib/feedback";

const put = vi.hoisted(() => vi.fn());
vi.mock("@vercel/blob", () => ({ put }));

const HOST = "game.example";
const send = async (body: unknown, origin: string | null = `https://${HOST}`) => {
  const { POST } = await import("@/app/api/feedback/route");
  const headers: Record<string, string> = { host: HOST, ...(origin && { origin }) };
  return (
    await POST({
      headers: new Headers(headers),
      json: () => Promise.resolve(body),
    } as unknown as Request)
  ).status;
};

describe("a note from a player", () => {
  beforeEach(() => {
    vi.resetModules();
    put.mockReset().mockResolvedValue({});
  });
  it("is kept privately, with the page and nothing about who sent it", async () => {
    expect(await send({ text: " Loved the sheep ", page: "/play" })).toBe(204);
    const [name, text, how] = put.mock.calls[0];
    expect(name).toMatch(/^\d{4}-\d\d-\d\d \d\d\.\d\d\.txt$/);
    expect(text).toBe("Loved the sheep\n\n(from /play)\n");
    expect(how).toMatchObject({ access: "private", addRandomSuffix: true });
  });
  it("has to be a note, from our own pages, and not one of thousands", async () => {
    expect(await send({ text: "Hi" }, null)).toBe(403);
    expect(await send({ text: "Hi" }, "https://elsewhere.example")).toBe(403);
    expect(await send({ text: "  " })).toBe(400);
    expect(await send(null)).toBe(400);
    expect(await send({ text: "x".repeat(MOST + 1) })).toBe(400);
    expect(put).not.toHaveBeenCalled();
    for (let i = 0; i < 40; i++) expect(await send({ text: "Hi" })).toBe(204);
    expect(await send({ text: "Hi" })).toBe(429);
  });
  it("says so if it couldn’t be kept", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    put.mockRejectedValue(new Error("full"));
    expect(await send({ text: "Hi" })).toBe(503);
  });
  it("doesn’t take a page’s word for where it’s from", () =>
    expect(readNote({ text: "Hi", page: "/<b>" })?.page).toBe("?"));
});
