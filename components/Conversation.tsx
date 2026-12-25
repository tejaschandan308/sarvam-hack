"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { fareText, type Line } from "../lib/scene.ts";
import type { useTheirTurn } from "../lib/useTheirTurn.ts";
import type { useVoice } from "../lib/useVoice.ts";
import { Action, ARROW } from "./Action.tsx";
import { WithFare } from "./Message.tsx";
import { Bars, MicButton, type Mic } from "./MicButton.tsx";
import { Icon } from "./Play.tsx";

/** Keeps "Koramangala-kke" on one line, with an invisible character that stops it splitting at the hyphen. */
export const unbroken = (text: string) => text.replaceAll("-", "-\u2060");

/** One person, one panel, one sentence at a time. While they speak it's theirs, and then it's yours. */
export function Conversation({ place, speaker, portrait, theirs, isPlaying, showEnglish, fare = null, busy, onBack, onMenu, children }: {
  place: string;
  speaker: string;
  portrait: ReactNode;
  theirs: ReturnType<typeof useTheirTurn>;
  isPlaying: boolean;
  showEnglish: boolean;
  /** Pointed out inside their line. */
  fare?: number | null;
  /** You're recording or waiting, so the menu would only get in the way. */
  busy: boolean;
  onBack: () => void;
  onMenu: () => void;
  children: ReactNode;
}) {
  const { line, failed, skip, again } = theirs;
  const language = showEnglish ? "english" : "roman";
  return (
    <>
      <header className="hud">
        <button className="clay pill back" onClick={onBack} aria-label={`Leave ${place} and go back to the street`}>
          <Icon path="M14.5 5.5 8 12l6.5 6.5" /> {place}
        </button>
        <button className="clay pill dots" onClick={onMenu} disabled={busy} aria-label="Menu">
          <Icon path="M5.5 12h.01M12 12h.01M18.5 12h.01" />
        </button>
      </header>
      <div className="portrait" aria-hidden="true">{portrait}</div>
      <section className={line ? "panel theirs" : "panel"} aria-label={line ? `${speaker} says` : "Your turn"}>
        {line ? (
          <>
            <p className="eyebrow">{isPlaying && <Bars />} {speaker}</p>
            <p className="says" aria-live="polite">
              <WithFare text={unbroken(line[language])} fare={fare === null ? undefined : fareText(fare)[language]} />
            </p>
            {failed ? (
              <>
                <p className="fine">The sound didn't play.</p>
                <button className="link" onClick={again}>Try the sound again</button>
                <Action icon={ARROW} onClick={skip}>Continue</Action>
              </>
            ) : (
              <button className="link" onClick={skip}>Skip audio</button>
            )}
          </>
        ) : (
          children
        )}
      </section>
    </>
  );
}

/** Your side of the panel. The words stay put from the moment you read them until you've said them. */
export function YourTurn({ status, reason, mic, example, voice, isFirst, children, more }: {
  status?: string;
  /** Why to try again, if the last one didn't work. */
  reason?: string;
  mic: Mic;
  /** The line to copy, if it's on screen. */
  example: Line | null;
  voice: ReturnType<typeof useVoice>;
  /** Before the first reply, say where your voice goes. */
  isFirst: boolean;
  children: ReactNode;
  more?: ReactNode;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const isListening = example !== null && voice.now?.text === example.kannada;
  const isIdle = mic.state === "idle";

  // The button you used to skip is gone, so carry on from the next thing to press.
  useEffect(() => {
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, []);

  async function hear(line: Line) {
    mic.setNotice("");
    const ending = await voice.say(line.kannada, "tutor");
    if (ending === "failed") mic.setNotice("The sound didn't play. You can still read the line and say it.");
  }

  return (
    <>
      <p className={mic.state === "recording" ? "eyebrow recording" : "eyebrow"} role="status">
        {mic.state === "recording" ? (
          <><Bars recording={mic.recording} /> Recording</>
        ) : isListening ? (
          <><Bars /> Listen first</>
        ) : (
          status ?? "Your turn"
        )}
      </p>
      {reason && <p className="reason" role="status">{reason}</p>}
      {children}
      {example && (
        <button
          className={isIdle && !isListening ? "link hear" : "link hear away"}
          onClick={() => hear(example)}
          aria-label={`Hear "${example.roman}"`}
        >
          <Icon path="M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /> Hear it
        </button>
      )}
      {isListening ? (
        <Action tone="quiet" onClick={voice.stop}><Bars /> Stop</Action>
      ) : (
        <MicButton mic={mic} ref={button} />
      )}
      {isFirst ? (
        <p className="fine">
          {mic.state === "starting" ? "Allow the microphone if your browser asks." : "Sarvam AI processes your voice."}
        </p>
      ) : (
        <div className={isIdle ? "more" : "more away"}>{more}</div>
      )}
    </>
  );
}
