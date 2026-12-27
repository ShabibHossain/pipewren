import { test } from "node:test";
import assert from "node:assert/strict";
import { plainText } from "../src/gmail.ts";

test("reads plain text from a nested email", () => {
  const data = Buffer.from("হ্যালো").toString("base64url");
  const payload = { mimeType: "multipart/alternative", parts: [{ mimeType: "text/plain", body: { data } }] };
  assert.equal(plainText(payload), "হ্যালো");
});
