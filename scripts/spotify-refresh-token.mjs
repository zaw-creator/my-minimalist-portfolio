#!/usr/bin/env node
// One-off helper: gets a Spotify refresh token for the "now playing" card.
//
// 1. In the Spotify Developer Dashboard, add this Redirect URI to your app:
//      http://127.0.0.1:3000/callback
// 2. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local
// 3. Run:  npm run spotify:token
// 4. Approve access in the browser. The script saves the refresh token to
//    .env.local as SPOTIFY_REFRESH_TOKEN (file readable only by you) instead of
//    printing it. Add the same value to your Vercel project's env vars.
//
// The script listens on 127.0.0.1:3000 to catch Spotify's redirect. If it can't
// (e.g. `npm run dev` holds that address), the browser lands on a page at
// 127.0.0.1:3000/callback (probably a 404); copy that whole URL from the address
// bar and paste it into this terminal.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { spawn } from "node:child_process";

const REDIRECT_URI = "http://127.0.0.1:3000/callback";
const SCOPES = ["user-read-currently-playing", "user-read-recently-played"];
const HOST = "127.0.0.1";
const PORT = 3000;
const ENV_FILE = path.resolve(process.cwd(), ".env.local");
const TOKEN_KEY = "SPOTIFY_REFRESH_TOKEN";

function loadEnvLocal() {
  if (!fs.existsSync(ENV_FILE)) return;
  for (const line of fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || process.env[m[1]]) continue;
    const quoted = m[2].match(/^(['"])(.*)\1$/);
    // Unquoted values: drop a trailing " # comment", like Next.js does.
    process.env[m[1]] = quoted ? quoted[2] : m[2].replace(/\s+#.*$/, "");
  }
}

// Write (or replace) SPOTIFY_REFRESH_TOKEN in .env.local, readable only by the owner.
function saveToken(token) {
  const lines = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/) : [];
  if (lines.length && lines[lines.length - 1] === "") lines.pop(); // the file's final newline
  const entry = `${TOKEN_KEY}=${token}`;
  const i = lines.findIndex((l) => new RegExp(`^\\s*(?:export\\s+)?${TOKEN_KEY}\\s*=`).test(l));
  if (i >= 0) lines[i] = entry;
  else lines.push(entry);
  fs.writeFileSync(ENV_FILE, lines.join("\n") + "\n", { mode: 0o600 });
  fs.chmodSync(ENV_FILE, 0o600);
}

// Text that came from a URL or Spotify: strip control characters (incl. terminal
// escape sequences) and cap the length before printing it.
function clean(text) {
  return String(text ?? "").replace(/[\u0000-\u001f\u007f-\u009f]/g, "").slice(0, 200);
}

function openInBrowser(url) {
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]] // no shell, so "&" in the URL is safe
        : ["xdg-open", [url]];
  try {
    spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
  } catch {
    /* fine: the URL is printed too */
  }
}

// Resolve with the callback URL, either by catching the redirect on
// 127.0.0.1:3000 or, if that address is busy, by asking the user to paste it.
// Requests whose state doesn't match are answered and ignored, so another page
// hitting /callback can't end or hijack the flow.
function waitForCallback(state) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, REDIRECT_URI);
      if (url.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }
      if (url.searchParams.get("state") !== state) {
        res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Ignored: this request doesn't belong to the current sign-in.");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Done. You can close this tab and return to the terminal.");
      server.close();
      resolve(url);
    });

    server.once("error", async (err) => {
      if (err.code !== "EADDRINUSE") return reject(err);
      console.log(
        `\n127.0.0.1:${PORT} is in use (is the dev server running?), so the redirect can't be caught automatically.\n` +
          "After approving, your browser will show a page at 127.0.0.1:3000/callback (likely a 404).\n"
      );
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      // If input ends without an answer (Ctrl+D, non-interactive run), fail clearly instead of exiting silently.
      let answered = false;
      rl.once("close", () => {
        if (!answered) reject(new Error("No URL was pasted."));
      });
      try {
        const pasted = await rl.question("Paste the full URL from the address bar here: ");
        answered = true;
        rl.close();
        resolve(new URL(pasted.trim()));
      } catch {
        answered = true;
        rl.close();
        reject(new Error("That doesn't look like a URL."));
      }
    });

    server.listen(PORT, HOST);
  });
}

async function main() {
  loadEnvLocal();
  const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
  if (!clientId || !clientSecret) {
    console.error("Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET. Add them to .env.local first.");
    process.exit(1);
  }

  const state = crypto.randomBytes(16).toString("hex");
  const authorizeUrl =
    "https://accounts.spotify.com/authorize?" +
    new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: REDIRECT_URI,
      scope: SCOPES.join(" "),
      state,
    });

  const callbackPromise = waitForCallback(state);
  console.log("\nOpen this URL to approve access (trying to open it for you):\n\n" + authorizeUrl + "\n");
  openInBrowser(authorizeUrl);

  const callback = await callbackPromise;
  // Check state first: anything else in a URL that isn't ours is not to be trusted or printed.
  if (callback.searchParams.get("state") !== state) {
    throw new Error("That URL doesn't belong to this sign-in (state mismatch). Please run the script again.");
  }
  const error = callback.searchParams.get("error");
  if (error) {
    // Spotify refused at the approval step, so no code was issued and nothing was exchanged.
    const detail = callback.searchParams.get("error_description");
    const hints = {
      access_denied: "You clicked Cancel (or the app isn't allowed for this account). Run the script again and click Agree.",
      server_error:
        "Spotify had an internal error at the approval step. Check that the Spotify account you approve with is listed\n" +
        "under your app's User Management (unless it's the app owner's account) and that the owner account has Premium,\n" +
        "then run the script again. If it keeps happening, it's on Spotify's side: try again later.",
    };
    throw new Error(
      `Spotify returned an error at the approval step: ${clean(error)}${detail ? ` (${clean(detail)})` : ""}.\n` +
        "No authorization code was issued, so nothing was saved.\n" +
        (hints[error] || "Run the script again; if it repeats, check the app's settings in the Spotify Developer Dashboard.")
    );
  }
  const code = callback.searchParams.get("code");
  if (!code) throw new Error("No authorization code in the callback URL.");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.refresh_token) {
    throw new Error(`Token exchange failed (${res.status}): ${clean(data.error_description || data.error || "unknown error")}`);
  }

  try {
    saveToken(data.refresh_token);
  } catch (err) {
    // Last resort so the sign-in isn't wasted; avoid running this in a logged/recorded terminal.
    console.error(`\nCouldn't write ${ENV_FILE} (${err.code || err.message}). Add this line to it yourself:\n`);
    console.log(`${TOKEN_KEY}=${data.refresh_token}\n`);
    return;
  }

  console.log(`\nSuccess. Saved ${TOKEN_KEY} to .env.local (readable only by you); the token isn't printed here.`);
  console.log("Next: restart `npm run dev`, and add the same value to your Vercel project's environment variables");
  console.log(`(e.g. \`vercel env add ${TOKEN_KEY}\`, which asks for the value instead of taking it on the command line).`);
}

main().catch((err) => {
  console.error("\n" + err.message);
  process.exit(1);
});
