// Server-only Spotify "now playing" endpoint for the landing-page card.
// Responds 200 with the current (or last played) track, or 204 when Spotify
// isn't configured or can't be reached, so the card hides quietly.
import { cached, getCredentials, getNowPlaying, getRecentlyPlayed, json, noContent } from "../_lib/spotify";

export const dynamic = "force-dynamic";

export async function GET() {
  const creds = getCredentials();
  if (!creds) return noContent();

  const data = await cached("now-playing", 15_000, async () => {
    const now = await getNowPlaying(creds);
    if (now) return { isPlaying: true, ...now };
    const [last] = await getRecentlyPlayed(creds, 1);
    return last ? { isPlaying: false, ...last } : null;
  });

  // The card polls every 30s anyway.
  return data ? json(data, 20) : noContent();
}
