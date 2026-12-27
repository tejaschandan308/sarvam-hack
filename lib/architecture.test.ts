import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

/** Every import that's still there when the app runs. Types are free to come from anywhere. */
function imports(file: string): string[] {
  const code = readFileSync(file, "utf8");
  return [...code.matchAll(/^import\s+(?!type\b)([^;]*?)from "([^"]+)"/gm)].flatMap(([, names, from]) => {
    const isOnlyTypes = /^\{/.test(names.trim()) && names.replace(/[{}]/g, "").split(",").filter((name) => name.trim()).every((name) => /^\s*type\s/.test(name));
    return isOnlyTypes ? [] : from;
  });
}

const files = (folder: string) => readdirSync(folder).filter((name) => /\.tsx?$/.test(name)).map((name) => `${folder}/${name}`);

test("the logic never depends on how the app looks", () => {
  for (const file of files("lib")) {
    for (const from of readFileSync(file, "utf8").matchAll(/from "([^"]+)"/g)) assert.doesNotMatch(from[1], /components\/|app\//, file);
  }
});

/** Only for turning what a component was given into something to read. None of these keep or decide anything. */
const FOR_DRAWING = ["explain", "scripts", "words", "scene", "results", "prefersStill", "neighbourhoods"];

test("components only draw what they're given, so they can be redesigned freely", () => {
  for (const file of files("components")) {
    // Only the test page uses this one.
    if (file.endsWith("HoldToTalk.tsx")) continue;
    for (const from of imports(file).filter((each) => each.includes("/lib/"))) {
      assert.ok(FOR_DRAWING.includes(from.match(/lib\/(\w+)\.ts/)![1]), `${file} imports ${from}`);
    }
    const code = readFileSync(file, "utf8");
    assert.doesNotMatch(code, /localStorage|fetch\(/, file);
  }
});
