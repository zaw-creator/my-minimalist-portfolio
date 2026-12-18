// Server-only Spotify listening history for the contact page.
// Responds 200 with { nowPlaying, tracks, since }: the track playing right now
// (or null) and the tracks played in the past 24 hours, newest first. Spotify
// only keeps the last 50 plays, so a busy day can be cut off at 50.
// Responds 204 when Spotify isn't configured or can't be reached, so the list hides quietly.
import { cached, getCredentials, getNowPlaying, getRecentlyPlayed, json, noContent } from "../_lib/spotify";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  const creds = getCredentials();
  if (!creds) return noContent();

  const data = await cached("recently-played", 30_000, async () => {
    const [nowPlaying, recent] = await Promise.all([getNowPlaying(creds), getRecentlyPlayed(creds, 50)]);
    const since = Date.now() - DAY_MS;
    return {
      nowPlaying,
      tracks: recent.filter((t) => Date.parse(t.playedAt) >= since),
      since: new Date(since).toISOString(),
    };
  });

  return data ? json(data, 30) : noContent();
}
