/** Something the grid can take up: more power in a place, or less if it's below nothing. The cost is what the grid pays for each MWh. Below nothing, it's paid. */
export type Offer = {
  name: string;
  note: string;
  where: string;
  mw: number;
  cost: number;
  /** Water or a battery: gone once it's been used */ once?: boolean;
};
/** An hour that has to be put right: how much more each place needs, or less. */
export type Moment = {
  when: string;
  what: string;
  need: { where: string; mw: number }[];
  offers: Offer[];
};

/* What's been taken up in an hour is kept as a number, with a bit for each offer. */
export const takes = (picked: number, i: number) => ((picked >> i) & 1) === 1;
export const toggled = (picked: number, i: number) => picked ^ (1 << i);
const taken = (m: Moment, picked: number) => m.offers.filter((_, i) => takes(picked, i));

/** How far over or under a place still is, in MW. */
export const gapAt = (m: Moment, picked: number, where: string) =>
  taken(m, picked).reduce((sum, o) => sum + (o.where === where ? o.mw : 0), 0) -
  (m.need.find((n) => n.where === where)?.mw ?? 0);
export const level = (m: Moment, picked: number) =>
  m.need.every((n) => gapAt(m, picked, n.where) === 0);
/** What an hour costs the grid, in £. */
export const costOf = (m: Moment, picked: number) =>
  taken(m, picked).reduce((sum, o) => sum + Math.abs(o.mw) * o.cost, 0);
export const total = (moments: readonly Moment[], picks: readonly number[]) =>
  moments.reduce((sum, m, i) => sum + costOf(m, picks[i] ?? 0), 0);

/** What can't be used again. */
export const usedUp = (moments: readonly Moment[], picks: readonly number[]) =>
  new Set(
    moments.flatMap((m, i) =>
      taken(m, picks[i] ?? 0)
        .filter((o) => o.once)
        .map((o) => o.name),
    ),
  );

const ways = (m: Moment, gone: ReadonlySet<string>) =>
  Array.from({ length: 2 ** m.offers.length }, (_, n) => n).filter(
    (n) => level(m, n) && !taken(m, n).some((o) => gone.has(o.name)),
  );

/** Every way of getting through it, from here on. */
export function plans(moments: readonly Moment[], so: readonly number[] = []): number[][] {
  const now = moments[so.length];
  return now
    ? ways(now, usedUp(moments, so)).flatMap((n) => plans(moments, [...so, n]))
    : [[...so]];
}

/** The cheapest way through, and the dearest. */
export function range(moments: readonly Moment[]): { best: number[]; worst: number[] } {
  const all = plans(moments).toSorted((a, b) => total(moments, a) - total(moments, b));
  return { best: all[0], worst: all[all.length - 1] };
}
