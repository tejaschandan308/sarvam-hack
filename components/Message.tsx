import { useContext } from "react";
import type { Feedback } from "../app/api/turn/route.ts";
import type { Meaning, TextId } from "../lib/explain.ts";
import { SCRIPTS } from "../lib/scripts.ts";
import { useSeen } from "../lib/learning.ts";
import type { Voice } from "../lib/sarvam.ts";
import { fareText, type Line, type Scene } from "../lib/scene.ts";
import { idsIn } from "../lib/words.ts";
import { InScript, Kannada } from "./Kannada.tsx";
import { CHECK, CROSS, Icon, Play, type Playback } from "./Play.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

export const WHO = {
  auto: { place: "manju", speaker: "manju", voice: "driver" },
  coffee: { place: "darshini", speaker: "coffee-seller", voice: "seller" },
} satisfies Record<Scene, { place: TextId; speaker: TextId; voice: Voice }>;

export type Message =
  | { from: "them"; scene: Scene; line: Line; fare: number | null }
  | {
      from: "you";
      scene: Scene;
      line: Line;
      feedback: Feedback;
      /** Why it didn't work, if it didn't. */
      reason?: Meaning;
      /** It didn't use up a reply, so it isn't scored either. */
      isFree?: boolean;
    };

export function MessageView({ message, showEnglish, ...playback }: {
  message: Message;
  showEnglish: boolean;
} & Playback) {
  const { line } = message;
  const meaning = useExplain()(line.meaning);
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const corrected = message.from === "you" && "line" in message.feedback ? message.feedback.line.roman : "";
  useSeen(idsIn(`${line.roman} ${corrected}`));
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
