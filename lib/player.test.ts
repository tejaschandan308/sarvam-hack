import assert from "node:assert/strict";
import { test } from "node:test";
import { createPlayer } from "./player.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

function setup({ load = async (text: string) => text, blocked = false, slowMs = 1000 } = {}) {
  const audio = {
    src: "",
    onended: null as (() => void) | null,
    onerror: null as (() => void) | null,
    play: async () => {
      if (blocked) throw new Error("NotAllowedError");
    },
    pause: () => {},
  };
  const states: (string | null)[] = [];
  const player = createPlayer<"driver">({
    speaker: () => audio as unknown as HTMLAudioElement,
    load,
    onChange: (now) => states.push(now && `${now.text} ${now.state}`),
    slowMs,
  });
  return { audio, states, ...player };
}

test("a line is over when its clip ends, not when it starts", async () => {
  const { audio, states, say } = setup();
  let ending = "";
  void say("one", "driver").then((how) => (ending = how));
  await tick();
  assert.deepEqual(states, ["one loading", "one playing"]);
  assert.equal(ending, "");
  audio.onended!();
  await tick();
  assert.equal(ending, "ended");
  assert.equal(states.at(-1), null);
});

test("an old clip that ends late can't end a newer line", async () => {
  const { audio, states, say, stop } = setup();
  const first = say("one", "driver");
  await tick();
  const oldEnd = audio.onended!;
  let second = "";
  void say("two", "driver").then((how) => (second = how));
  await tick();
  assert.equal(await first, "stopped");
  oldEnd();
  await tick();
  assert.equal(second, "");
  assert.equal(states.at(-1), "two playing");
  // Otherwise its timer keeps the tests from finishing.
  stop();
});

test("a clip that loads after it was stopped never plays", async () => {
  let deliver = (_src: string) => {};
  const { audio, states, say, stop } = setup({ load: () => new Promise<string>((resolve) => (deliver = resolve)) });
  const line = say("one", "driver");
  stop();
  deliver("late");
  assert.equal(await line, "stopped");
  await tick();
  assert.equal(audio.src, "");
  assert.equal(states.at(-1), null);
});

test("blocked, broken and very slow clips all fail, so the game can go on", async () => {
  assert.equal(await setup({ blocked: true }).say("one", "driver"), "failed");
  assert.equal(await setup({ load: async () => { throw new Error("502"); } }).say("one", "driver"), "failed");
  assert.equal(await setup({ load: () => new Promise(() => {}), slowMs: 10 }).say("one", "driver"), "failed");
});
