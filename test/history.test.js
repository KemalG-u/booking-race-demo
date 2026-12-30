import assert from "node:assert/strict";
import { test } from "node:test";
import { buildContext, lastMessages } from "../src/history.js";

const messages = [
  { role: "user", content: "Hi, I'm Maya and I need a crown on Tuesday at 10:00" },
  ...Array.from({ length: 40 }, (_, i) => ({ role: i % 2 ? "user" : "assistant", content: `message ${i}` })),
];
const facts = { name: "Maya", treatment: "crown", time: "Tuesday 10:00", dentist: null };

test("keeping only the last ten messages loses the name", () => {
  assert.ok(!JSON.stringify(lastMessages(messages, 10)).includes("Maya"));
});

test("pinned facts survive and the context stays short", () => {
  const context = buildContext({ facts, messages }, 10);
  assert.equal(context.length, 11);
  for (const value of ["Maya", "crown", "Tuesday 10:00"]) assert.ok(context[0].content.includes(value));
  assert.ok(!context[0].content.includes("dentist"));
});
