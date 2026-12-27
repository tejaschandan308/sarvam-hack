"use client";

import { useContext } from "react";
import type { Scene } from "../lib/scene.ts";
import type { Lesson } from "../lib/useApp.ts";
import { quoting } from "../lib/words.ts";
import { Action } from "./Action.tsx";
import { Sheet } from "./Sheet.tsx";
import { Steps } from "./Steps.tsx";
import { PLACES } from "./places.ts";
import { ScriptContext, useExplain, useText } from "./useExplain.ts";

const STAGES = 3;

/** What you're about to do, how far along you are, and what it will be like this time. */
export function LessonSheet({ lesson, onStart, onClose }: {
  /** Null while it's closed. */
  lesson: Lesson | null;
  onStart: (scene: Scene, justRead?: string[]) => void;
  onClose: () => void;
}) {
  const t = useText();
  const explain = useExplain();
  const script = useContext(ScriptContext);
  const place = lesson && PLACES[lesson.scene];
  return (
    <Sheet title={place ? t(place.go) : ""} isOpen={lesson !== null} onClose={onClose}>
      {lesson && place && (
        <div className="lesson">
          <img src={place.picture} width={512} height={512} alt="" />
          <div>
            <p className="lead">{t(place.goal)}</p>
            <Steps
              label={t("progress")}
              done={lesson.place.isDone ? STAGES : lesson.place.number - 1}
              total={STAGES}
              part={lesson.place.count / lesson.place.total}
            />
            <p className="fine">
              {explain(lesson.preview)}
              {lesson.reused && ` ${quoting(t("works-here-too"), script)}`}
            </p>
          </div>
          <Action icon="arrow" onClick={() => onStart(lesson.scene, lesson.reused ?? undefined)}>{t("start")}</Action>
        </div>
      )}
    </Sheet>
  );
}
