import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createClient } from "redis";
import { FakeCalendar } from "../src/calendar.js";
import { bookSafe, bookUnsafe } from "../src/booking.js";
import { withLock } from "../src/lock.js";

let redis;
before(async () => { redis = await createClient({ url: process.env.REDIS_URL }).connect(); });
after(() => redis.close());

const slot = (dentist, patient, start = 900, end = 930) => ({ dentist, patient, start, end });
const count = (results, status) => results.filter((r) => r.status === status).length;

test("without a lock, two patients both get the same slot", async () => {
  const deps = { calendar: new FakeCalendar(), redis };
  const results = await Promise.all([bookUnsafe(deps, slot("a", "p1")), bookUnsafe(deps, slot("a", "p2"))]);
  assert.equal(count(results, "booked"), 2);
});

test("with the lock, ten patients at once produce one booking", async () => {
  const deps = { calendar: new FakeCalendar(), redis };
  const results = await Promise.all(Array.from({ length: 10 }, (_, i) => bookSafe(deps, slot("b", `p${i}`))));
  assert.equal(count(results, "booked"), 1);
  assert.equal(count(results, "taken"), 9);
  assert.equal(deps.calendar.events.length, 1);
});

test("one patient sending two quick messages gets one booking", async () => {
  const deps = { calendar: new FakeCalendar(), redis };
  const results = await Promise.all([bookSafe(deps, slot("c", "p1")), bookSafe(deps, slot("c", "p1"))]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["already-booked", "booked"]);
  assert.equal(deps.calendar.events.length, 1);
});

test("visits of different length cannot overlap", async () => {
  const deps = { calendar: new FakeCalendar(), redis };
  const results = await Promise.all([bookSafe(deps, slot("d", "p1", 900, 1000)), bookSafe(deps, slot("d", "p2", 930, 1000))]);
  assert.equal(count(results, "booked"), 1);
});

test("two dentists can be booked for the same time", async () => {
  const deps = { calendar: new FakeCalendar(), redis };
  const results = await Promise.all([bookSafe(deps, slot("e", "p1")), bookSafe(deps, slot("f", "p2"))]);
  assert.equal(count(results, "booked"), 2);
});

test("the lock is released when the booking fails", async () => {
  await assert.rejects(withLock(redis, "lock:test", async () => { throw new Error("calendar down"); }), /calendar down/);
  assert.equal(await withLock(redis, "lock:test", async () => "ok"), "ok");
});
