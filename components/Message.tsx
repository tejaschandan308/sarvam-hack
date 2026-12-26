import { useContext } from "react";
import type { Meaning } from "../lib/explain.ts";
import { WHO, type Feedback, type Message } from "../lib/results.ts";
import { fareText } from "../lib/scene.ts";
import { SCRIPTS } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import { InScript, Kannada } from "./Kannada.tsx";
import { CHECK, CROSS, Icon, Play } from "./Play.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

export function MessageView({ message, showEnglish, ...playback }: {
  message: Message;
  showEnglish: boolean;
} & Playback) {
  const { line } = message;
  const meaning = useExplain()(line.meaning);
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  if (message.from === "them") {
    const fare = message.fare === null ? null : fareText(message.fare);
    const { speaker, voice } = WHO[message.scene];
    return (
      <li className="message them">
        <span className="sr-only">{t(speaker)}:</span>
        <div>
          <p className="roman" lang={SCRIPTS[script].lang}><WithFare text={spell(line)} fare={fare ? spell(fare) : undefined} /></p>
          <InScript as="p" className="kannada"><WithFare text={line.kannada} fare={fare?.kannada} /></InScript>
          {showEnglish && <p className="english"><WithFare text={meaning} fare={fare?.figure} /></p>}
        </div>
        <Play line={line} voice={voice} {...playback} />
      </li>
    );
  }
  return (
    <li className="message you">
      <span className="sr-only">{t("you")}:</span>
      <div className="words">
        <Kannada as="p" className="roman" line={line} />
        {showEnglish && meaning && <p className="english">{meaning}</p>}
      </div>
      <FeedbackView feedback={message.feedback} reason={message.reason} {...playback} />
    </li>
  );
}

function FeedbackView({ feedback, reason, ...playback }: { feedback: Feedback; reason?: Meaning } & Playback) {
  const explain = useExplain();
  const t = useText();
  if (feedback.kind === "unchecked") return reason ? <p className="reason">{explain(reason)}</p> : null;
  if (feedback.kind === "correct") {
    return (
      <p className="feedback correct">
        <Icon path={CHECK} /> {t("correct")}
      </p>
    );
  }
  const better = feedback.kind === "better";
  return (
    <div className={`feedback ${feedback.kind}`}>
      <div>
        <p className="feedback-title">
          <Icon path={better ? "M4 14c3-6 5-6 8-2s5 4 8-2" : CROSS} />
          {better ? t("better-was") : t("try-this", { reason: explain(reason ?? {}) })}
        </p>
        <Kannada as="p" className="roman" line={feedback.line} />
        <InScript as="p" className="kannada">{feedback.line.kannada}</InScript>
      </div>
      <Play line={feedback.line} voice="tutor" {...playback} />
    </div>
  );
}

/** Marks the price inside his line, so the words and the number can be matched up. */
export function WithFare({ text, fare }: { text: string; fare?: string }) {
  const at = fare ? text.indexOf(fare) : -1;
  if (!fare || at < 0) return text;
  return <>{text.slice(0, at)}<mark>{fare}</mark>{text.slice(at + fare.length)}</>;
}
