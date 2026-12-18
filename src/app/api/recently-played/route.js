// Server-only Spotify listening history for the contact page.
// Responds 200 with { nowPlaying, tracks, since }: the track playing right now
// (or null) and the most recent tracks played in the past 24 hours, newest
// first. The two together make at most MAX_TRACKS rows: a playing track takes
// one of the slots.
// Responds 204 when Spotify isn't configured or can't be reached, so the list hides quietly.
import { cached, getCredentials, getNowPlaying, getRecentlyPlayed, json, noContent } from "../_lib/spotify";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_TRACKS = 5;

export async function GET() {
  const creds = getCredentials();
  if (!creds) return noContent();

  const data = await cached("recently-played", 30_000, async () => {
    const [nowPlaying, recent] = await Promise.all([getNowPlaying(creds), getRecentlyPlayed(creds, MAX_TRACKS)]);
    const since = Date.now() - DAY_MS;
    const slots = nowPlaying ? MAX_TRACKS - 1 : MAX_TRACKS;
    return {
      nowPlaying,
      tracks: recent.filter((t) => Date.parse(t.playedAt) >= since).slice(0, slots),
      since: new Date(since).toISOString(),
    };
  });

  return data ? json(data, 30) : noContent();
}
