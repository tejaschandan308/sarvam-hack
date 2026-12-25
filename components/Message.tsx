import type { Feedback } from "../app/api/turn/route.ts";
import { fareText, type Line } from "../lib/scene.ts";
import { Icon, Play, type Playback } from "./Play.tsx";

export type Message =
  | { from: "driver"; line: Line; fare: number | null }
  | { from: "you"; line: Line; inKannada: boolean; feedback: Feedback };

export function MessageView({ message, showEnglish, ...playback }: {
  message: Message;
  showEnglish: boolean;
} & Playback) {
  const { line } = message;
  if (message.from === "driver") {
    const fare = message.fare === null ? null : fareText(message.fare);
    return (
      <li className="message driver">
        <span className="sr-only">Driver:</span>
        <div>
          <p className="roman"><WithFare text={line.roman} fare={fare?.roman} /></p>
          <p className="kannada" lang="kn"><WithFare text={line.kannada} fare={fare?.kannada} /></p>
          {showEnglish && <p className="english"><WithFare text={line.english} fare={fare?.english} /></p>}
        </div>
        <Play line={line} voice="driver" {...playback} />
      </li>
    );
  }
  return (
    <li className="message you">
      <span className="sr-only">You:</span>
      <div className="words">
        <p className="roman">{line.roman}</p>
        {showEnglish && message.inKannada && <p className="english">{line.english}</p>}
      </div>
      <FeedbackView feedback={message.feedback} inKannada={message.inKannada} {...playback} />
    </li>
  );
}

export function FeedbackView({ feedback, inKannada, ...playback }: {
  feedback: Feedback;
  inKannada: boolean;
} & Playback) {
  if (feedback.kind === "unchecked") return null;
  if (feedback.kind === "correct") {
    return (
      <p className="feedback correct">
        <Icon path="M5 12.5l4.5 4.5L19 7.5" /> Correct
      </p>
    );
  }
  const better = feedback.kind === "better";
  const title = better
    ? "He understood. Better:"
    : inKannada
      ? "That won't move the fare. Try:"
      : "That wasn't Kannada. Try:";
  return (
    <div className={`feedback ${feedback.kind}`}>
      <div>
        <p className="feedback-title">
          <Icon path={better ? "M4 14c3-6 5-6 8-2s5 4 8-2" : "M7 7l10 10M17 7L7 17"} />
          {title}
        </p>
        <p className="roman">{feedback.line.roman}</p>
        <p className="kannada" lang="kn">{feedback.line.kannada}</p>
      </div>
      <Play line={feedback.line} voice="tutor" {...playback} />
    </div>
  );
}

/** Marks the price inside his line, so the words and the number can be matched up. */
function WithFare({ text, fare }: { text: string; fare?: string }) {
  const at = fare ? text.indexOf(fare) : -1;
  if (!fare || at < 0) return text;
  return <>{text.slice(0, at)}<mark>{fare}</mark>{text.slice(at + fare.length)}</>;
}
