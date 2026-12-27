import { test } from "node:test";
import assert from "node:assert/strict";
import type { Connector } from "../src/connector.ts";
import { Store, sync } from "../src/sync.ts";

const fake: Connector = {
  name: "fake",
  async connect() {},
  async fetchSince() {
    const m = { platform: "fake", externalId: "1", threadId: "t", senderId: "s", text: "hi", sentAt: new Date() };
    return { messages: [m, m], nextCursor: "1" };
  },
};

test("syncing twice adds no duplicates", async () => {
  const store = new Store();
  assert.equal(await sync(fake, store), 1);
  assert.equal(await sync(fake, store), 0);
});
