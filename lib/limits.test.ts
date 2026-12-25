import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS, spend } from "./limits.ts";

const from = (ip: string) => new Request("http://localhost", { headers: { "x-real-ip": ip } });
const { visitor, everyone } = LIMITS.turns;

test("one visitor can't go over their limit, even with many replies at once", async () => {
  const tries = await Promise.all(Array.from({ length: visitor + 20 }, () => spend(from("1.1.1.1"), "turns")));
  assert.equal(tries.filter(Boolean).length, visitor);
  assert.ok(await spend(from("2.2.2.2"), "turns"), "someone else can still play");
});

test("the whole game stops at the limit for everyone", async () => {
  let played = visitor + 1;
  for (let i = 0; played < everyone; i++, played++) {
    assert.ok(await spend(from(`3.3.${i % 200}.1`), "turns"));
  }
  assert.ok(!(await spend(from("4.4.4.4"), "turns")));
  assert.ok(await spend(from("4.4.4.4"), "letters", 50), "voice is counted on its own");
});

test("a home's IPv6 addresses count as one visitor", async () => {
  assert.ok(await spend(from("2001:db8:1:2:aaaa::1"), "letters", LIMITS.letters.visitor));
  assert.ok(!(await spend(from("2001:db8:1:2:bbbb::1"), "letters", 1)));
});
