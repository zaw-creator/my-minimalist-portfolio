"use client";
import { useEffect, useState } from "react";
import styles from "./now-playing.module.css";
import { timeAgo } from "../utils/time-ago";

const POLL_MS = 30_000;

export default function NowPlaying() {
  const [track, setTrack] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let latest = 0; // only the newest request may update state

    const load = async () => {
      if (document.visibilityState === "hidden") return;
      const id = ++latest;
      let next = null;
      try {
        const res = await fetch("/api/now-playing", { cache: "no-store" });
        const data = res.status === 200 ? await res.json() : null;
        next = data?.title ? data : null;
      } catch {
        next = null;
      }
      if (!cancelled && id === latest) setTrack(next);
    };

    load();
    const id = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  // Not configured, Spotify unavailable, or nothing to show: render nothing.
  if (!track) return null;

  const label = track.isPlaying
    ? "Now playing"
    : `Last played${track.playedAt ? ` · ${timeAgo(track.playedAt)}` : ""}`;

  const Wrapper = track.songUrl ? "a" : "div";
  const linkProps = track.songUrl
    ? {
        href: track.songUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": `${label} on Spotify: ${track.title} by ${track.artist}`,
      }
    : {};

  return (
    <Wrapper className={styles.card} {...linkProps}>
      {track.albumImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.art} src={track.albumImageUrl} alt="" width={44} height={44} />
      ) : (
        <div className={styles.art} />
      )}
      <div className={styles.text}>
        <div className={styles.label}>
          {track.isPlaying ? (
            <span className={styles.bars} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <span className={styles.dot} aria-hidden="true" />
          )}
          {label}
        </div>
        <div className={styles.title}>{track.title}</div>
        <div className={styles.artist}>{track.artist}</div>
      </div>
    </Wrapper>
  );
}
