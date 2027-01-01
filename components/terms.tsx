"use client";

import { Check, Search } from "lucide-react";
import { useState } from "react";

import { isSide } from "@/components/long-short";
import { Rich, ShowMe } from "@/components/rich";
import { Card, MAIN, PageHead, Pick } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import { KNOWN_AT } from "@/lib/drills";
import { KNOWN } from "@/lib/stores";
import { CATEGORIES, TERMS, type Category, type Term } from "@/lib/terms";

const ALL = "all";
const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

/** The word itself first, then a match on the name, then one in the meaning. */
const match = (name: string, words: string) =>
  name.toLowerCase() === words ? 2 : Number(name.toLowerCase().includes(words));

const Entry = ({ t, known }: { t: Term; known: boolean }) => (
  <div className="border-t border-edge py-4 first:mt-2 first:border-0">
    <dt className="display flex items-center gap-2 text-xl">
      {t.name}
      {known && <Check className="size-5 text-good" aria-label="You know this one" />}
    </dt>
    <dd className="mt-1 max-w-[66ch]">{t.is}</dd>
    <dd className="mt-1.5 max-w-[66ch] text-muted">
      <strong className="text-text">Why it matters: </strong>
      <Rich>{t.why}</Rich>
    </dd>
    {isSide(t.id) && (
      <dd>
        <ShowMe id={t.id}>Long, short and flat, explained</ShowMe>
      </dd>
    )}
  </div>
);

export function Terms() {
  const { value: known } = useStored(KNOWN);
  const [find, setFind] = useState("");
  const [cat, setCat] = useState<Category | typeof ALL>(ALL);
  const words = find.trim().toLowerCase().replaceAll("'", "’");
  const shown = TERMS.filter(
    (t) =>
      (cat === ALL || t.cat === cat) &&
      (!words || `${t.name} ${t.is}`.toLowerCase().includes(words)),
  ).toSorted(
    (a, b) =>
      (words ? match(b.name, words) - match(a.name, words) : 0) || a.name.localeCompare(b.name),
  );
  // A search is best first. Otherwise they go by subject, with the ones to start with at the top
  const sections =
    words || cat !== ALL
      ? [{ key: "found", name: null, list: shown }]
      : CATEGORY_KEYS.map((key) => ({
          key,
          name: CATEGORIES[key],
          list: shown.filter((t) => t.cat === key),
        }));
  return (
    <main className={MAIN}>
      <PageHead
        inLearn
        title="Glossary"
        help={`${TERMS.length} words about power, from a turbine to your bill. What each one means, and why it matters.`}
      />
      <Card>
        <label htmlFor="find" className="sr-only">
          Find a word
        </label>
        <div className="relative">
          <Search className="absolute top-3.5 left-3.5 size-5 text-muted" aria-hidden />
          <input
            id="find"
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Find a word"
            className="min-h-12 w-full rounded-xl border-2 border-edge bg-card pr-3 pl-11 text-lg placeholder:text-muted"
          />
        </div>
        <div className="mt-3">
          <Pick
            label="Kind of word"
            options={[ALL, ...CATEGORY_KEYS] as (Category | typeof ALL)[]}
            value={cat}
            onChange={setCat}
            names={{ [ALL]: "All", ...CATEGORIES }}
          />
        </div>
        <p aria-live="polite" className="mt-4 text-muted">
          {shown.length
            ? `${shown.length} ${shown.length === 1 ? "word" : "words"}`
            : "Nothing by that name."}
        </p>
        {sections.map(({ key, name, list }) => (
          <section key={key} aria-label={name ?? "Words"} className="mt-6 first-of-type:mt-3">
            {name && <h2 className="rounded-xl bg-soft px-4 py-2 text-lg font-bold">{name}</h2>}
            <dl>
              {list.map((t) => (
                <Entry key={t.id} t={t} known={(known[t.id] ?? 0) >= KNOWN_AT} />
              ))}
            </dl>
          </section>
        ))}
      </Card>
    </main>
  );
}
