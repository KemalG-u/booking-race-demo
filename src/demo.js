import { createClient } from "redis";
import { FakeCalendar } from "./calendar.js";
import { bookSafe, bookUnsafe } from "./booking.js";

const redis = await createClient({ url: process.env.REDIS_URL }).connect();
for (const book of [bookUnsafe, bookSafe]) {
  const calendar = new FakeCalendar();
  const requests = Array.from({ length: 10 }, (_, i) =>
    book({ calendar, redis }, { dentist: "demo", start: 900, end: 930, patient: `patient-${i}` }));
  const results = await Promise.all(requests);
  const confirmed = results.filter((r) => r.status === "booked").length;
  console.log(`${book.name}: 10 patients ask for 09:00, ${confirmed} get a confirmation`);
}
await redis.close();
