import type { Message } from "../lib/results.ts";
import type { Score } from "../lib/ride.ts";
import type { Playback } from "../lib/talk.ts";
import { MessageView } from "./Message.tsx";
import { useText } from "./useExplain.ts";

export function Chat({ messages, showEnglish, ...playback }: { messages: Message[]; showEnglish: boolean } & Playback) {
  return (
    <ol className="chat">
      {messages.map((message, i) => (
        <MessageView key={i} message={message} showEnglish={showEnglish} {...playback} />
      ))}
    </ol>
  );
}

/** How the ride went, with every correction. */
export function Review({ score, messages, showEnglish, onAgain, ...playback }: {
  /** Null if they haven't taken a ride. */
  score: Score | null;
  messages: Message[];
  showEnglish: boolean;
  onAgain: () => void;
} & Playback) {
  const t = useText();
  return (
    <>
      {score && <section className="score">
        {score.fare !== null && (
          <p className="stars" role="img" aria-label={t("stars", { count: score.stars })}>
            {[1, 2, 3].map((n) => <span key={n} className={n <= score.stars ? "lit" : ""}>★</span>)}
          </p>
        )}
        <p>{t("sentences-correct", { count: score.correct, total: score.checked })}</p>
        {score.fare !== null && <p>{t("paid-and-left", { fare: `₹${score.fare}`, left: `₹${score.moneyLeft}` })}</p>}
        {score.fare !== null && score.stars < 3 && <p className="fine">{t("three-stars", { fare: `₹${score.target}` })}</p>}
        <button className="link" onClick={onAgain}>{t("ride-again")}</button>
      </section>}
      <Chat messages={messages} showEnglish={showEnglish} {...playback} />
    </>
  );
}
