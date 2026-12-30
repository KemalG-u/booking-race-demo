# Two chat booking bugs, reproduced and fixed

A small demo of two bugs that show up when a booking bot goes live. All data is fictional, the calendar is a stand-in, and no AI model or WhatsApp account is connected.

## 1. Two patients get the same slot

The bot checks the calendar, then books. If a second request arrives between those two steps, both checks see a free slot.

`src/booking.js` has both versions. The fixed one runs the check and the booking under one Redis lock per dentist:

- The lock is per dentist, not per slot, because a 60 minute visit can overlap two 30 minute slots.
- If the same patient sends two quick messages, the second one returns the existing booking.
- Two dentists can still be booked at the same time.

## 2. The bot forgets the patient

If only the last few messages are sent to the model, the name from the first message drops out. `src/history.js` keeps the booking facts apart from the message window and always sends them, so the context stays short.

## Run it

Needs Node.js 22 and a Redis server.

```
npm ci
REDIS_URL=redis://localhost:6379 npm run demo
REDIS_URL=redis://localhost:6379 npm test
```

The tests also show the broken versions failing. They run against a real Redis in GitHub Actions.

## What this does not cover

- An event that staff add by hand between the check and the booking. The lock only covers bookings made through the bot.
- A calendar call that takes longer than the lock lasts (15 seconds). A real integration needs a shorter timeout on that call, and a check after a timeout, because the event may still have been created.
