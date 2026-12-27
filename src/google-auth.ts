import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, createHash } from "node:crypto";
import { spawn } from "node:child_process";

const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

async function requestToken(params: Record<string, string>) {
  const res = await fetch(TOKEN_URL, { method: "POST", body: new URLSearchParams(params) });
  const data: any = await res.json();
  if (!res.ok) throw new Error(`Google sign-in failed: ${data.error}. Delete gmail.token.json and retry.`);
  return data;
}

async function signIn(id: string, secret: string): Promise<string> {
  const state = randomBytes(16).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const redirect = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

  const code = new Promise<string>((resolve, reject) => {
    server.on("request", (req, res) => {
      const q = new URL(req.url ?? "/", redirect).searchParams;
      if (q.get("state") !== state) return void res.writeHead(404).end();
      res.end("Done. You can close this tab.");
      const c = q.get("code");
      c ? resolve(c) : reject(new Error(`Sign-in refused: ${q.get("error")}`));
    });
  });

  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: id, redirect_uri: redirect, response_type: "code", scope: SCOPE,
    access_type: "offline", prompt: "consent", state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  console.log(`\nOpen this link to sign in:\n${url}\n`);
  spawn("xdg-open", [url], { stdio: "ignore" }).on("error", () => {});

  try {
    const data = await requestToken({
      client_id: id, client_secret: secret, code: await code,
      code_verifier: verifier, redirect_uri: redirect, grant_type: "authorization_code",
    });
    return data.refresh_token;
  } finally {
    server.close();
  }
}

export async function getAccessToken(credentialsPath: string, tokenPath: string): Promise<string> {
  const { installed } = JSON.parse(await readFile(credentialsPath, "utf8"));
  const { client_id, client_secret } = installed;
  let refresh: string;
  try {
    refresh = JSON.parse(await readFile(tokenPath, "utf8")).refresh_token;
  } catch (e: any) {
    if (e.code !== "ENOENT") throw e;
    refresh = await signIn(client_id, client_secret);
    await writeFile(tokenPath, JSON.stringify({ refresh_token: refresh }), { mode: 0o600 });
  }
  const data = await requestToken({ client_id, client_secret, refresh_token: refresh, grant_type: "refresh_token" });
  return data.access_token;
}
