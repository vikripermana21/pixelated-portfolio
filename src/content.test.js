import { test } from "node:test";
import assert from "node:assert/strict";
import { about, projects } from "./content.js";

test("every entry has a title, a text and working kinds of links", () => {
  assert.ok(projects.length > 0);
  for (const entry of [about, ...projects]) {
    assert.ok(entry.title?.trim(), "title is missing");
    assert.ok(entry.text?.trim(), `${entry.title}: text is missing`);
    for (const { label, url } of entry.links ?? []) {
      assert.ok(label?.trim(), `${entry.title}: a link has no label`);
      assert.match(new URL(url).protocol, /^(https|mailto):$/);
    }
    if (entry.image) assert.ok(entry.image.alt?.trim(), `${entry.title}: alt is missing`);
  }
});
