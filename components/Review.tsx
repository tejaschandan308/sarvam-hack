import { stars, type GameState } from "../lib/negotiate.ts";
import { LOCAL_FARE, START_MONEY } from "../lib/scene.ts";
import { MessageView, type Message } from "./Message.tsx";
import type { Playback } from "./Play.tsx";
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
export function Review({ game, messages, showEnglish, onAgain, ...playback }: {
  game: GameState;
  messages: Message[];
  showEnglish: boolean;
  onAgain: () => void;
} & Playback) {
  const t = useText();
  const checked = messages.flatMap((m) =>
    m.from === "you" && m.scene === "auto" && !m.isFree && m.feedback.kind !== "unchecked" ? [m.feedback.kind] : [],
  );
  const correct = checked.filter((kind) => kind === "correct").length;
  const fare = game.status === "deal" ? game.fare : null;
  const rating = fare === null ? 0 : stars(fare, correct, checked.length);
  return (
    <>
      {messages.some(({ scene }) => scene === "auto") && <section className="score">
        {fare !== null && (
          <p className="stars" role="img" aria-label={t("stars", { count: rating })}>
            {[1, 2, 3].map((n) => <span key={n} className={n <= rating ? "lit" : ""}>★</span>)}
          </p>
        )}
        <p>{t("sentences-correct", { count: correct, total: checked.length })}</p>
        {fare !== null && <p>{t("paid-and-left", { fare: `₹${fare}`, left: `₹${START_MONEY - fare}` })}</p>}
        {fare !== null && rating < 3 && (
          <p className="fine">{t("three-stars", { fare: `₹${LOCAL_FARE + 20}` })}</p>
        )}
        <button className="link" onClick={onAgain}>{t("ride-again")}</button>
      </section>}
      <Chat messages={messages} showEnglish={showEnglish} {...playback} />
    </>
  );
}
