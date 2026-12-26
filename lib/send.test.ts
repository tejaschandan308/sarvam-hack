import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { send } from "./send.ts";

const real = globalThis.fetch;
afterEach(() => void (globalThis.fetch = real));
const audio = new Blob(["x"]);
let calls = 0;
function answers(...each: (() => Response | Promise<Response>)[]) {
  calls = 0;
  globalThis.fetch = async () => each[Math.min(calls++, each.length - 1)]();
}
const json = (body: object, status = 200) => () => Response.json(body, { status });
const page = (status: number) => () => new Response("<html>", { status, headers: { "content-type": "text/html" } });
const lost = () => Promise.reject(new TypeError("Failed to fetch"));
const go = (options = {}) => send("/api/turn", audio, { language: "en" }, { retryAfterMs: 1, ...options });

test("a dropped connection is tried once more before anyone is told", async () => {
  answers(lost, json({ heard: "hi" }));
  assert.deepEqual(await go(), { heard: "hi" });
  answers(lost);
  assert.deepEqual(await go(), { error: "offline" });
  assert.equal(calls, 2);
});

test("a page from the host isn't called a connection problem", async () => {
  answers(page(504));
  assert.deepEqual(await go(), { error: "failed" });
  assert.equal(calls, 2);
  answers(page(429));
  assert.deepEqual(await go(), { error: "too-many-tries" });
  assert.equal(calls, 1);
});

test("our own error is passed on, and isn't sent again", async () => {
  answers(json({ error: "no-more-today" }, 429));
  assert.deepEqual(await go(), { error: "no-more-today" });
  assert.equal(calls, 1);
});

test("it never waits forever, and leaving stops it", async () => {
  globalThis.fetch = (_, init) => new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("aborted"))));
  assert.deepEqual(await go({ giveUpMs: 10 }), { error: "failed" });
  const leaving = new AbortController();
  const waiting = go({ signal: leaving.signal });
  leaving.abort();
  assert.deepEqual(await waiting, { error: "failed" });
});
