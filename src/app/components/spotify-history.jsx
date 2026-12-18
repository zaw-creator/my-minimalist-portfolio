"use client";
import { useEffect, useState } from "react";
import styles from "./spotify-history.module.css";
import { timeAgo } from "../utils/time-ago";

const POLL_MS = 60_000;

function Row({ track, current = false }) {
  const Tag = track.songUrl ? "a" : "div";
  const linkProps = track.songUrl ? { href: track.songUrl, target: "_blank", rel: "noopener noreferrer" } : {};

  return (
    <li>
      <Tag className={`${styles.row} ${current ? styles.current : ""}`} {...linkProps}>
        {track.albumImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.art} src={track.albumImageUrl} alt="" width={40} height={40} loading="lazy" />
        ) : (
          <div className={styles.art} aria-hidden="true" />
        )}
        <div className={styles.text}>
          <div className={styles.title}>{track.title}</div>
          <div className={styles.artist}>{track.artist}</div>
        </div>
        {current ? (
          <span className={styles.nowLabel}>
            <span className={styles.bars} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Now playing
          </span>
        ) : (
          <time className={styles.when} dateTime={track.playedAt} title={new Date(track.playedAt).toLocaleString()}>
            {timeAgo(track.playedAt)}
          </time>
        )}
      </Tag>
    </li>
  );
}

export default function SpotifyHistory() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let latest = 0; // only the newest request may update state

    const load = async () => {
      if (document.visibilityState === "hidden") return;
      const id = ++latest;
      let next = null;
      try {
        const res = await fetch("/api/recently-played", { cache: "no-store" });
        next = res.status === 200 ? await res.json() : null;
      } catch {
        next = null;
      }
      if (!cancelled && id === latest) setData(next && Array.isArray(next.tracks) ? next : null);
    };

    load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  // Not configured or Spotify unavailable: show nothing.
  if (!data) return null;

  const { nowPlaying, tracks } = data;
  const shown = tracks.length + (nowPlaying ? 1 : 0);
  const meta = shown
    ? `${shown === 1 ? "Latest track" : `Latest ${shown} tracks`} · last 24 hours`
    : "Last 24 hours";

  return (
    <section className={styles.panel} aria-labelledby="spotify-history-heading">
      <div className={styles.header}>
        <h2 id="spotify-history-heading" className={styles.heading}>
          Listening on Spotify
        </h2>
        <span className={styles.meta}>{meta}</span>
      </div>

      {nowPlaying || tracks.length ? (
        <ul className={styles.list}>
          {nowPlaying && <Row track={nowPlaying} current />}
          {tracks.map((track) => (
            <Row key={`${track.playedAt}-${track.id ?? track.title}`} track={track} />
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>Nothing played in the last 24 hours.</p>
      )}
    </section>
  );
}
