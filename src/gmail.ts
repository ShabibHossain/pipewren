import type { Connector, Message } from "./connector.ts";
import { getAccessToken } from "./google-auth.ts";

const API = "https://gmail.googleapis.com/gmail/v1/users/me/messages";

export function plainText(part: any): string {
  if (part?.mimeType === "text/plain" && part.body?.data) {
    return Buffer.from(part.body.data, "base64url").toString("utf8");
  }
  return (part?.parts ?? []).map(plainText).join("");
}

export class GmailConnector implements Connector {
  name = "gmail";
  private token = "";

  async connect(c: Record<string, string>) {
    this.token = await getAccessToken(c.credentialsPath, c.tokenPath);
  }

  private async get(url: string): Promise<any> {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${this.token}` } });
    if (!res.ok) throw new Error(`Gmail ${res.status}: ${await res.text()}`);
    return res.json();
  }

  async fetchSince(cursor: string | null) {
    // First run: last 7 days. Later: from the newest message, with a small overlap.
    const q = cursor ? `after:${Math.floor(Number(cursor) / 1000) - 60}` : "newer_than:7d";
    const messages: Message[] = [];
    let newest = Number(cursor ?? 0);
    let page = "";
    do {
      const list = await this.get(`${API}?${new URLSearchParams({ q, pageToken: page })}`);
      for (const { id } of list.messages ?? []) {
        const m = await this.get(`${API}/${id}?format=full`);
        const from = m.payload.headers.find((h: any) => h.name.toLowerCase() === "from");
        newest = Math.max(newest, Number(m.internalDate));
        messages.push({
          platform: this.name,
          externalId: m.id,
          threadId: m.threadId,
          senderId: from?.value ?? "",
          text: plainText(m.payload) || m.snippet || "",
          sentAt: new Date(Number(m.internalDate)),
        });
      }
      page = list.nextPageToken ?? "";
    } while (page);
    return { messages, nextCursor: String(newest || Date.now()) };
  }
}
