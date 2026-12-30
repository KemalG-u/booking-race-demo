// The bug: keeping only the last N messages drops the name given in the first one.
export function lastMessages(messages, max) {
  return messages.slice(-max);
}

// The fix: booking facts live outside the message window and are always sent.
// Saving them is a job for the bot's function calls, not for the model's memory.
export function buildContext({ facts, messages }, max) {
  const known = Object.entries(facts).filter(([, value]) => value);
  const summary = known.map(([key, value]) => `${key}: ${value}`).join("\n");
  const pinned = known.length ? [{ role: "system", content: `Known so far:\n${summary}` }] : [];
  return [...pinned, ...messages.slice(-max)];
}
