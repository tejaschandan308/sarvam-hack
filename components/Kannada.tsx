import { useContext } from "react";
import { SCRIPTS } from "../lib/scripts.ts";
import { ScriptContext, useSpell } from "./useExplain.ts";

type Spellings = { roman: string; kannada: string };

/** A line or a word in the letters they picked. */
export function Kannada({ line, as: Tag = "span", className }: { line: Spellings; as?: "span" | "p" | "b" | "dt" | "dd"; className?: string }) {
  const script = useContext(ScriptContext);
  return <Tag className={className} lang={SCRIPTS[script].lang}>{useSpell()(line)}</Tag>;
}

/** The same thing in Kannada script underneath, unless that's what they're already reading. */
export function InScript({ children, as: Tag = "span", className = "script" }: { children: React.ReactNode; as?: "span" | "p"; className?: string }) {
  return useContext(ScriptContext) === "kannada" ? null : <Tag className={className} lang="kn">{children}</Tag>;
}
