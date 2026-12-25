import type { Feedback } from "../app/api/turn/route.ts";
import type { Voice } from "../lib/sarvam.ts";
import { fareText, type Line } from "../lib/scene.ts";
import { Icon, Play, type Playback } from "./Play.tsx";

export type Scene = "auto" | "coffee";
export const WHO = {
  auto: { place: "Manju", speaker: "Manju", voice: "driver" },
  coffee: { place: "Darshini", speaker: "Coffee seller", voice: "seller" },
} satisfies Record<Scene, { place: string; speaker: string; voice: Voice }>;

export type Message =
  | { from: "them"; scene: Scene; line: Line; fare: number | null }
  | {
      from: "you";
      scene: Scene;
      line: Line;
      feedback: Feedback;
      /** Why it didn't work, if it didn't. */
      reason?: string;
    };

export function MessageView({ message, showEnglish, ...playback }: {
  message: Message;
  showEnglish: boolean;
} & Playback) {
  const { line } = message;
  if (message.from === "them") {
    const fare = message.fare === null ? null : fareText(message.fare);
    const { speaker, voice } = WHO[message.scene];
    return (
      <li className="message them">
        <span className="sr-only">{speaker}:</span>
        <div>
          <p className="roman"><WithFare text={line.roman} fare={fare?.roman} /></p>
          <p className="kannada" lang="kn"><WithFare text={line.kannada} fare={fare?.kannada} /></p>
          {showEnglish && <p className="english"><WithFare text={line.english} fare={fare?.english} /></p>}
        </div>
        <Play line={line} voice={voice} {...playback} />
      </li>
    );
  }
  return (
    <li className="message you">
      <span className="sr-only">You:</span>
      <div className="words">
        <p className="roman">{line.roman}</p>
        {showEnglish && line.english && <p className="english">{line.english}</p>}
      </div>
      <FeedbackView feedback={message.feedback} reason={message.reason} {...playback} />
    </li>
  );
}

function FeedbackView({ feedback, reason, ...playback }: { feedback: Feedback; reason?: string } & Playback) {
  if (feedback.kind === "unchecked") return reason ? <p className="reason">{reason}</p> : null;
  if (feedback.kind === "correct") {
    return (
      <p className="feedback correct">
        <Icon path="M5 12.5l4.5 4.5L19 7.5" /> Correct
      </p>
    );
  }
  const better = feedback.kind === "better";
  return (
    <div className={`feedback ${feedback.kind}`}>
      <div>
        <p className="feedback-title">
          <Icon path={better ? "M4 14c3-6 5-6 8-2s5 4 8-2" : "M7 7l10 10M17 7L7 17"} />
          {better ? "You were understood. Better:" : `${reason} Try:`}
        </p>
        <p className="roman">{feedback.line.roman}</p>
        <p className="kannada" lang="kn">{feedback.line.kannada}</p>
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
