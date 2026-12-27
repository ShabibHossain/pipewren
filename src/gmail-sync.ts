import { GmailConnector } from "./gmail.ts";
import { Store, sync } from "./sync.ts";

const gmail = new GmailConnector();
await gmail.connect({ credentialsPath: "credentials.json", tokenPath: "gmail.token.json" });
const store = new Store();
console.log("First sync, new messages:", await sync(gmail, store));
console.log("Second sync, new messages:", await sync(gmail, store));
