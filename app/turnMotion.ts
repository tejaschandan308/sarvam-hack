import { answerOf, closest, wrongIn } from "../lib/build.ts";
import { isOrderId, orderOf } from "../lib/rounds.ts";
import type { Cards, Stage } from "../lib/talk.ts";

/** The first retry empties every slot. Only mark actual errors, including
 * when the learner chose a different valid fruit or ticket quantity. */
export function mistakes(cards: Pick<Cards, "slots" | "placed" | "wrong">, stage: Pick<Stage, "round" | "deal">) {
  if (!cards.wrong.length) return [];
  const words = answerOf(cards.slots);
  const alternatives = isOrderId(stage.round) ? orderOf(stage.round, stage.deal).ways ?? [] : [];
  const best = closest(cards.placed, [{ words, reply: "" }, ...alternatives.filter(a => a.words.length === words.length)]);
  return wrongIn(cards.placed, best.words);
}

/** The lesson has already moved on. Keep the previous purchase for the
 * receipt animation only. The wallet is the source of the actual payment. */
export function receipt(from: Stage, to: Stage): Stage | null {
  if (from.session !== to.session || from.turn + 1 !== to.turn || from.scene === to.scene ||
      from.money === null || to.money === null || from.money <= to.money) return null;
  return { ...to, scene: from.scene, round: from.round, deal: { ...from.deal, paid: from.money - to.money } };
}

/** These three stops have fixed rounds. Turn advances only on success and
 * survives retries, replays and microphone state changes. The two alternate
 * drives use the same round names as the original route. */
export function sceneAction({ scene, turn, deal }: Pick<Stage, "scene" | "turn" | "deal">) {
  if (scene === "coffee") return turn === 0 ? "waiting" : turn === 1 ? "sugar" : "served";
  if (scene === "house") return ([undefined, "clean", "time", "thanks"] as const)[turn];
  if (scene === "way") {
    if (turn === 0) return "parked";
    if (turn === 1) return "straight";
    if (turn === 2) return deal.twist === "right" ? "right" : "left";
    return deal.twist === "ahead" ? "ahead" : "stop";
  }
}

export type SceneAction = ReturnType<typeof sceneAction>;
