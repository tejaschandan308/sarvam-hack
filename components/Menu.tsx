import { useContext } from "react";
import type { Choice } from "../lib/negotiate.ts";
import type { Line } from "../lib/scene.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LANGUAGES, type Language, type Meaning } from "../lib/explain.ts";
import { SCRIPTS, scriptsFor, spelled, type Script } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import type { View } from "../lib/useApp.ts";
import { word } from "../lib/words.ts";
import { Icon } from "./Icon.tsx";
import { Play } from "./Play.tsx";
import { LanguageContext, ScriptContext, useExplain, useText } from "./useExplain.ts";

export type EffectsSetting = { label: Meaning; enabled: boolean; toggle: () => void };

/** Everything you might want, kept off the screen until you ask. None of it uses up a reply. */
export function Menu({ views, onOpen, effects }: { effects: EffectsSetting; views: [View, string][]; onOpen: (view: View) => void }) {
  const t = useText();
  const explain = useExplain();
  const { name } = LANGUAGES[useContext(LanguageContext)];
  return (
    <ul className="menu">
      {views.map(([view, label]) => (
        <li key={view}>
          <button onClick={() => onOpen(view)}>
            {label} {view === "language" && <span className="now">{name}</span>} <Icon name="next" />
          </button>
        </li>
      ))}
      <li>
        <button onClick={effects.toggle} aria-pressed={effects.enabled}>
          {explain(effects.label)}
          <span>{t(effects.enabled ? "on" : "off")}</span>
        </button>
      </li>
    </ul>
  );
}

/** Other things to say to him, by what they do. Looking is free. */
export function Choices({ choices, onChoose }: { choices: Choice[]; onChoose: (choice: Choice) => void }) {
  const explain = useExplain();
  const t = useText();
  return (
    <ul className="menu">
      {choices.map((choice) => (
        <li key={choice.phrase.intent}><button onClick={() => onChoose(choice)}>{explain(choice.label)}</button></li>
      ))}
      <li className="fine">{t("looking-is-free")}</li>
    </ul>
  );
}

/** Shows each kind of letters better than its name does. */
const SAMPLE = word("swalpa");

/** Which language to read everything in, which letters to read the Kannada in, and whether to show the meaning under your line. */
export function Languages({ onPick, onPickScript, showMeanings, onToggleMeanings }: {
  onPick: (language: Language) => void;
  onPickScript: (script: Script) => void;
  showMeanings: boolean;
  onToggleMeanings: () => void;
}) {
  const current = useContext(LanguageContext);
  const script = useContext(ScriptContext);
  const t = useText();
  return (
    <ul className="menu">
      {(Object.keys(LANGUAGES) as Language[]).map((language) => (
        <li key={language}>
          <button onClick={() => onPick(language)} aria-pressed={language === current} lang={language}>
            {LANGUAGES[language].name} {language === current && <span><Icon name="check" /></span>}
          </button>
        </li>
      ))}
      <li>
        <p id="letters">{t("read-kannada-in")}</p>
        <div className="letters" role="group" aria-labelledby="letters">
          {scriptsFor(LANGUAGES[current].script, script).map((each) => (
            <button key={each} onClick={() => onPickScript(each)} aria-pressed={each === script}>
              <b lang={SCRIPTS[each].lang}>{spelled({ ...SAMPLE, roman: "Swalpa" }, each)}</b> <small>{t(SCRIPTS[each].name)}</small>
            </button>
          ))}
        </div>
        {script === "tamil" && <p className="fine">{t("soft-letters")}</p>}
      </li>
      <li>
        <button onClick={onToggleMeanings} aria-pressed={showMeanings}>
          {t("meaning-under-line")} <span>{t(showMeanings ? "on" : "off")}</span>
        </button>
      </li>
    </ul>
  );
}

/** A line in Kannada script, in letters they can sound out, and what it means. */
export function Original({ title, line, voice, ...playback }: { title: string; line: Line; voice: Voice } & Playback) {
  const explain = useExplain();
  const t = useText();
  const script = useContext(ScriptContext);
  // Reading Kannada script already, so English letters are the ones that help.
  const letters = script === "kannada" ? "latin" : script;
  return (
    <section className="original">
      <div>
        <h3>{title}</h3>
        <dl>
          <dt>{t("kannada")}</dt><dd className="kannada" lang="kn">{line.kannada}</dd>
          <dt>{t(SCRIPTS[letters].name)}</dt><dd className="roman" lang={SCRIPTS[letters].lang}>{spelled(line, letters)}</dd>
          <dt>{t("meaning")}</dt><dd>{explain(line.meaning)}</dd>
        </dl>
      </div>
      <Play line={line} voice={voice} {...playback} />
    </section>
  );
}
