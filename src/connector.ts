export type Message = {
  platform: string;
  externalId: string; // used to skip duplicates
  threadId: string;
  senderId: string;
  text: string;
  sentAt: Date;
};

export interface Connector {
  name: string;
  connect(credentials: Record<string, string>): Promise<void>;
  fetchSince(cursor: string | null): Promise<{ messages: Message[]; nextCursor: string }>;
  send?(threadId: string, text: string): Promise<void>; // only if supported
}
