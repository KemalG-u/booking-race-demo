import { withLock } from "./lock.js";

// The bug: another request can pass the check before this one has inserted.
export async function bookUnsafe({ calendar }, { dentist, start, end, patient }) {
  const taken = await calendar.list(dentist, start, end);
  if (taken.length) return { status: "taken" };
  return { status: "booked", event: await calendar.insert({ dentist, start, end, patient }) };
}

// The fix: check and insert happen under one lock per dentist. The lock is not
// per slot, because a 60 minute visit can overlap two 30 minute slots.
export async function bookSafe({ calendar, redis }, { dentist, start, end, patient }) {
  return withLock(redis, `lock:dentist:${dentist}`, async () => {
    const taken = await calendar.list(dentist, start, end);
    const own = taken.find((e) => e.patient === patient && e.start === start && e.end === end);
    if (own) return { status: "already-booked", event: own };
    if (taken.length) return { status: "taken" };
    return { status: "booked", event: await calendar.insert({ dentist, start, end, patient }) };
  });
}
