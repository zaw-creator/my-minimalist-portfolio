// Shared server-side Spotify helpers for the /api/now-playing and
// /api/recently-played routes. The `_lib` folder is private to the App Router
// (never a route), and nothing here is imported by client components, so the
// credentials below never reach the browser.

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

/** The three env vars, or null when any is missing (callers then hide quietly). */
export function getCredentials() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) return null;
  return { clientId: SPOTIFY_CLIENT_ID, clientSecret: SPOTIFY_CLIENT_SECRET, refreshToken: SPOTIFY_REFRESH_TOKEN };
}

// Reuse the access token across requests (and across both routes) until shortly before it expires.
let cachedToken = null; // { value, expiresAt }
let tokenRequest = null; // shared by parallel callers, so a cold start refreshes once

async function getAccessToken(creds) {
  if (cachedToken && Date.now() < cachedToken.expiresAt) return cachedToken.value;
  tokenRequest ??= refreshAccessToken(creds).finally(() => {
    tokenRequest = null;
  });
  return tokenRequest;
}

async function refreshAccessToken({ clientId, clientSecret, refreshToken }) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`token refresh failed (${res.status})`);

  const data = await res.json();
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + Math.max(0, (data.expires_in ?? 3600) - 60) * 1000,
  };
  return cachedToken.value;
}

async function spotifyGet(creds, path) {
  const token = await getAccessToken(creds);
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401) cachedToken = null; // expired or revoked: refresh next time
  return res;
}

function allowUrl(value, host) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === host ? url.href : null;
  } catch {
    return null;
  }
}

/** Spotify track object → the small public shape the UI needs (null for episodes, ads, etc.). */
export function toTrack(item) {
  if (!item || item.type !== "track") return null;
  const images = item.album?.images ?? [];
  // Spotify lists images largest first; the smallest (64px) is plenty for the UI.
  const image = images[images.length - 1] ?? images[0];
  return {
    id: item.id ?? null,
    title: item.name,
    artist: (item.artists ?? []).map((a) => a.name).join(", "),
    album: item.album?.name ?? "",
    // Only pass through URLs on Spotify's own hosts.
    albumImageUrl: allowUrl(image?.url, "i.scdn.co"),
    songUrl: allowUrl(item.external_urls?.spotify, "open.spotify.com"),
  };
}

/** The track playing right now, or null (nothing playing, paused, a podcast, or Spotify said no). */
export async function getNowPlaying(creds) {
  const res = await spotifyGet(creds, "/me/player/currently-playing");
  if (res.status !== 200) return null;
  const now = await res.json();
  return now.is_playing ? toTrack(now.item) : null;
}

/**
 * Recently played tracks, newest first, each with `playedAt`.
 * Spotify only keeps the last 50 plays, so `limit` is capped at 50.
 */
export async function getRecentlyPlayed(creds, limit = 50) {
  const res = await spotifyGet(creds, `/me/player/recently-played?limit=${Math.min(Math.max(limit, 1), 50)}`);
  if (!res.ok) throw new Error(`recently-played failed (${res.status})`);
  const data = await res.json();
  return (data.items ?? [])
    .map((entry) => {
      const track = toTrack(entry.track);
      return track && entry.played_at ? { ...track, playedAt: entry.played_at } : null;
    })
    .filter(Boolean)
    .sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));
}

// Short in-memory result cache per route, so requests that miss the CDN cache
// (e.g. with a random query string) can't make every hit call Spotify, and
// concurrent requests share one lookup. Failures are cached too, as null.
const results = new Map(); // key -> { data, at }
const inFlight = new Map(); // key -> Promise

export async function cached(key, ttlMs, lookup) {
  const hit = results.get(key);
  if (hit && Date.now() - hit.at <= ttlMs) return hit.data;

  if (!inFlight.has(key)) {
    inFlight.set(
      key,
      (async () => {
        let data = null;
        try {
          data = await lookup();
        } catch (err) {
          // Log only our own fixed messages, or just the error type (a JSON parse
          // error's message can quote the response body).
          console.error(`[${key}] Spotify lookup failed:`, err.name === "Error" ? err.message : err.name);
        }
        results.set(key, { data, at: Date.now() });
      })().finally(() => inFlight.delete(key))
    );
  }
  await inFlight.get(key);
  return results.get(key).data;
}

export function noContent() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export function json(body, sMaxAge = 20) {
  return Response.json(body, {
    // Let Vercel's CDN absorb bursts.
    headers: { "Cache-Control": `public, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 2}` },
  });
}
