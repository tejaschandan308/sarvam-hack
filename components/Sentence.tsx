"use client";

import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Line } from "../lib/scene.ts";
import { SCRIPTS } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import { piecesOf } from "../lib/words.ts";
import { Icon } from "./Icon.tsx";
import { InScript } from "./Kannada.tsx";
import { LanguageContext, ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/**
 * Kannada in the letters you picked. Tap a dotted word to see what it means, or show that under each one.
 */
export function Sentence({ line, play, onWord, withMeanings = false, marked = [], put }: {
  line: Line;
  play: Playback["play"];
  /** They tapped one. */
  onWord?: () => void;
  withMeanings?: boolean;
  /** The words to pick out, by id. */
  marked?: string[];
  /** What's there instead of a word, by its place in the line. */
  put?: (place: number) => ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLParagraphElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const language = useContext(LanguageContext);
  const pieces = piecesOf(line);
  const key = line.kannada;
  const word = open === null ? null : pieces[open]?.word;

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
      {pieces.map((part, i) => {
        const isMarked = part.word?.id && marked.includes(part.word.id);
        return (
          <span key={i}>
            {i > 0 && " "}
            {put?.(i) ?? (part.word ? (
              <button
                className={["word", open === i && "on", isMarked && "marked"].filter(Boolean).join(" ")}
                data-word={i}
                onClick={() => {
                  setOpen(open === i ? null : i);
                  onWord?.();
                }}
                aria-expanded={open === i}
              >
                {spell(part)}
              </button>
            ) : (
              spell(part)
            ))}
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
