import { setTimeout as sleep } from "node:timers/promises";

// Stand-in for a calendar API: every call takes time, and insert() accepts
// overlapping events, as Google Calendar does.
export class FakeCalendar {
  events = [];
  constructor(delayMs = 20) {
    this.delayMs = delayMs;
  }
  async list(dentist, start, end) {
    await sleep(this.delayMs);
    return this.events.filter((e) => e.dentist === dentist && e.start < end && start < e.end);
  }
  async insert(event) {
    await sleep(this.delayMs);
    const saved = { id: this.events.length + 1, ...event };
    this.events.push(saved);
    return saved;
  }
}
