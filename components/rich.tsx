"use client";

import { X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { MarginTry, Worries, isWorry } from "@/components/cash-or-value";
import { HomesTry } from "@/components/homes-try";
import { LongShort, isSide } from "@/components/long-short";
import { Quiet } from "@/components/ui";
import { CATEGORIES, term } from "@/lib/terms";

const Open = createContext<(id: string) => void>(() => {});

/** A sheet over the page, closed by its button, Escape or a tap outside. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    // Escape closes it from the keyboard; the click is only for a tap outside
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[640px] overflow-y-auto rounded-t-2xl bg-card p-0 text-text sm:mb-auto sm:rounded-2xl"
    >
      <div className="p-5 pb-8">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="display text-2xl">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => ref.current?.close()}
            className="-mt-1.5 -mr-1.5 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-soft"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Lets any text on the page open the glossary. */
export function Glossary({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);
  const t = id ? term(id) : undefined;
  return (
    <Open.Provider value={setId}>
      {children}
      {t && (
        <Sheet key={t.id} title={t.name} onClose={() => setId(null)}>
          <p className="text-sm font-semibold text-muted">{CATEGORIES[t.cat]}</p>
          <p className="mt-2 text-[17px]">{t.is}</p>
          <p className="mt-3 rounded-xl bg-soft px-4 py-3">
            <strong>Why it matters: </strong>
            <Rich>{t.why}</Rich>
          </p>
          {isSide(t.id) && <LongShort id={t.id} />}
          {t.id === "variationmargin" && <MarginTry />}
          {["supplier", "fixedtariff", "naturalhedge"].includes(t.id) && <HomesTry />}
          {isWorry(t.id) && <Worries id={t.id} />}
        </Sheet>
      )}
    </Open.Provider>
  );
}

/** Opens a word's page in the glossary, for when a line of text isn't enough. */
export function ShowMe({ id, children }: { id: string; children: ReactNode }) {
  const open = useContext(Open);
  return (
    <Quiet className="mt-2" onClick={() => open(id)}>
      {children}
    </Quiet>
  );
}

/** Text with **bold** and [[glossary links]]. */
export function Rich({ children }: { children: string }) {
  const open = useContext(Open);
  // A link can't break across lines, so it keeps hold of any full stop or comma after it
  return children.split(/(\*\*.+?\*\*|\[\[.+?\]\][.,:;)]?)/g).map((part, i) => {
    // Bold can hold a link, so it's read again inside
    if (part.startsWith("**"))
      return (
        // oxlint-disable-next-line react/no-array-index-key
        <strong key={i}>
          <Rich>{part.slice(2, -2)}</Rich>
        </strong>
      );
    if (!part.startsWith("[[")) return part;
    const end = part.indexOf("]]");
    const [id, words] = part.slice(2, end).split("|");
    return (
      // oxlint-disable-next-line react/no-array-index-key
      <span key={i} className="whitespace-nowrap">
        <button
          type="button"
          onClick={() => open(id)}
          className="rounded-sm whitespace-normal underline decoration-chart decoration-dotted decoration-2 underline-offset-3 hover:bg-soft"
        >
          {words ?? id}
        </button>
        {part.slice(end + 2)}
      </span>
    );
  });
}

/** Paragraphs of it. */
export const Text = ({ lines }: { lines: string[] }) =>
  lines.map((l) => (
    <p key={l} className="max-w-[66ch]">
      <Rich>{l}</Rich>
    </p>
  ));
