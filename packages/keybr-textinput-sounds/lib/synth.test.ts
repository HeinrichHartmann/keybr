// Fork test (not in upstream).
import { test } from "node:test";
import { equal, isNull } from "rich-assert";
import { soundOfKey } from "./synth.ts";

test("letters map to instruments by sound group", () => {
  equal(soundOfKey("a")?.kind, "vowel");
  equal(soundOfKey("É")?.kind, "vowel");
  equal(soundOfKey("s")?.kind, "fricative");
  equal(soundOfKey("m")?.kind, "nasal");
  equal(soundOfKey("l")?.kind, "liquid");
  equal(soundOfKey("t")?.kind, "stop");
});

test("space is a snare, punctuation a rim shot, modifiers are silent", () => {
  equal(soundOfKey(" ")?.kind, "snare");
  equal(soundOfKey(".")?.kind, "rim");
  isNull(soundOfKey("Shift"));
});

test("same letter, same note", () => {
  equal(JSON.stringify(soundOfKey("e")), JSON.stringify(soundOfKey("E")));
});
