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
