"use client";

import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clueOf, isGap, type Gap, type Part } from "../lib/frame.ts";
import type { Line } from "../lib/scene.ts";
import { SCRIPTS } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import { piecesOf, type Piece } from "../lib/words.ts";
import { Icon } from "./Icon.tsx";
import { InScript } from "./Kannada.tsx";
import { LanguageContext, ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/**
 * Kannada in the letters you picked. Tap a dotted word to see what it means, or show that under each one. A part
 * that's left out shows what it means and maybe how it starts, and tapping it brings the
 * words back.
 */
export function Sentence({ line, parts, onReveal, play, withMeanings = false, marked = [] }: {
  line?: Line;
  /** Instead of a whole line. */
  parts?: Part[];
  onReveal?: () => void;
  play: Playback["play"];
  withMeanings?: boolean;
  /** The words to pick out, by id. */
  marked?: string[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLParagraphElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const language = useContext(LanguageContext);
  const all: Part[] = parts ?? piecesOf(line!);
  const key = all.map((part) => (isGap(part) ? part.filled.length : part.roman)).join(" ");
  const flat = all.flatMap((part): (Piece | Gap)[] => (isGap(part) ? [...part.filled, ...(part.left > 0 ? [part] : [])] : [part]));
  const opened = open === null ? undefined : flat[open];
  const word = opened && !isGap(opened) ? opened.word : null;

  useEffect(() => setOpen(null), [key]);

  useEffect(() => {
    if (open === null) return;
    const close = (event: Event) => {
      const isKey = event instanceof KeyboardEvent;
      if (isKey ? event.key === "Escape" : !box.current!.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  // Under its word, but never off the side of the screen.
  useLayoutEffect(() => {
    if (!word) return;
    const at = box.current!.querySelector<HTMLElement>(`[data-word="${open}"]`)!;
    const left = at.offsetLeft + at.offsetWidth / 2 - tip.current!.offsetWidth / 2;
    const most = box.current!.offsetWidth - tip.current!.offsetWidth;
    tip.current!.style.left = `${Math.max(0, Math.min(left, most))}px`;
    tip.current!.style.top = `${at.offsetTop + at.offsetHeight + 6}px`;
  }, [open]);

  return (
    <p className={withMeanings ? "sentence spaced" : "sentence"} ref={box} lang={SCRIPTS[script].lang}>
      {flat.map((part, i) => {
        if (isGap(part)) {
          const meaning = explain(part.meaning);
          return (
            <span key={i}>
              {i > 0 && " "}
              <button className="gap" onClick={onReveal} aria-label={t("show-words", { meaning })} lang={language}>
                {part.clue.length > 0 ? (
                  <span><b lang={SCRIPTS[script].lang}>{part.clue.map((each) => clueOf(spell(each))).join(" ")}</b>{meaning}</span>
                ) : (
                  <><Icon name="bulb" /> {part.filled.length > 0 ? "…" : meaning}</>
                )}
              </button>
            </span>
          );
        }
        const isMarked = part.word?.id && marked.includes(part.word.id);
        return (
          <span key={i}>
            {i > 0 && " "}
            {part.word ? (
              <button
                className={["word", open === i && "on", isMarked && "marked"].filter(Boolean).join(" ")}
                data-word={i}
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
              >
                {spell(part)}
              </button>
            ) : (
              spell(part)
            )}
            {withMeanings && part.word && <small lang={language}>{explain(part.word.meaning)}</small>}
          </span>
        );
      })}
      {word && (
        <span className="tip" ref={tip} role="status" lang={language}>
          <button onClick={() => void play(word, "tutor")} aria-label={t("hear-line", { line: spell(word) })}>
            <Icon name="speaker" />
          </button>
          <span><b>{explain(word.meaning)}</b><InScript>{word.kannada}</InScript></span>
        </span>
      )}
    </p>
  );
}
