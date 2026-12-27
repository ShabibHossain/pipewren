import type { Connector, Message } from "./connector.ts";

// In memory for now; a database replaces this later.
export class Store {
  messages = new Map<string, Message>();
  cursors = new Map<string, string>();
}

export async function sync(connector: Connector, store: Store): Promise<number> {
  const cursor = store.cursors.get(connector.name) ?? null;
  const { messages, nextCursor } = await connector.fetchSince(cursor);
  let added = 0;
  for (const m of messages) {
    const key = JSON.stringify([m.platform, m.externalId]);
    if (store.messages.has(key)) continue;
    store.messages.set(key, m);
    added++;
  }
  store.cursors.set(connector.name, nextCursor); // only after messages are saved
  return added;
}
