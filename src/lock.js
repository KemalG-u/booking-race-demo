import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end return 0`;

// Runs fn while holding a Redis lock. Only the holder can release it.
// ttlMs must be longer than fn can take: an expired lock protects nothing.
export async function withLock(redis, key, fn, { ttlMs = 15000, waitMs = 10000 } = {}) {
  const token = randomUUID();
  const deadline = Date.now() + waitMs;
  while (!(await redis.set(key, token, { NX: true, PX: ttlMs }))) {
    if (Date.now() > deadline) throw new Error(`Could not get lock ${key}`);
    await sleep(10 + Math.random() * 20);
  }
  try {
    return await fn();
  } finally {
    await redis.eval(RELEASE, { keys: [key], arguments: [token] });
  }
}
