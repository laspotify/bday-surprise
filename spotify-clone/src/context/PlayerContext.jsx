import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getTrack } from "../lib/musicDB.js";

/**
 * PlayerProvider — single source of truth for playback.
 *
 * Owns ONE hidden <audio> element (rendered at the bottom of the tree)
 * and a queue of tracks. Exposes a stable API:
 *
 *   playTrack(track, queue?)  — load + play, optionally seeding queue
 *   playQueue(tracks, index)  — replace queue and play index
 *   togglePlay()              — pause/resume
 *   next() / previous()       — queue navigation (prev restarts if t>3s)
 *   seek(seconds)             — absolute seek
 *   setVolume(0..1)           — perceptual cube curve applied internally
 *   toggleMute()              — preserves prior volume
 *   toggleShuffle()           — randomize next picks
 *   cycleRepeat()             — off → all → one
 *
 * State the UI subscribes to:
 *   currentTrack, queue, queueIndex, isPlaying,
 *   currentTime, duration, buffered,
 *   volume, muted, shuffle, repeat,
 *   error
 */

const PlayerContext = createContext(null);

const REPEAT = { OFF: "off", ALL: "all", ONE: "one" };

// Perceptual loudness — linear sliders feel too aggressive at the top end.
// Cubing approximates human loudness perception (~ -60 dB at 0.25 input).
const toAudioVolume = (v) => Math.max(0, Math.min(1, v)) ** 3;

export function PlayerProvider({ children }) {
  // ─── Refs ────────────────────────────────────────────────────────────────
  const audioRef = useRef(null);
  const blobUrlRef = useRef(null);     // current object URL (revoke on swap)
  const lastVolumeRef = useRef(0.7);   // restore-on-unmute target
  const shuffleHistoryRef = useRef([]); // for "previous" under shuffle

  // ─── State ───────────────────────────────────────────────────────────────
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolumeState] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(REPEAT.OFF);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // ─── Load a track into <audio> ───────────────────────────────────────────
  const loadTrack = useCallback(async (track, autoPlay = true) => {
    if (!track || !audioRef.current) return;
    setError(null);
    setLoading(true);

    try {
      // Fetch the blob (might be passed in already, or just an id ref)
      let blob = track.blob;
      if (!blob && track.id != null) {
        const full = await getTrack(track.id);
        blob = full?.blob;
        if (!blob) throw new Error("Track blob missing from IndexedDB");
      }

      // Revoke prior URL to avoid leaks
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;

      const audio = audioRef.current;
      audio.src = url;
      audio.load();

      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (autoPlay) {
        try {
          await audio.play();
        } catch (e) {
          // Browsers can block autoplay without a user gesture — fine, leave paused
          console.warn("[Player] play() blocked:", e.message);
          setIsPlaying(false);
        }
      }
    } catch (e) {
      console.error("[Player] loadTrack failed:", e);
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Public actions ──────────────────────────────────────────────────────
  const playTrack = useCallback(
    (track, queueOverride) => {
      const q = queueOverride && queueOverride.length ? queueOverride : [track];
      const idx = Math.max(0, q.findIndex((t) => t.id === track.id));
      shuffleHistoryRef.current = [];
      setQueue(q);
      setQueueIndex(idx);
      loadTrack(track, true);
    },
    [loadTrack]
  );

  const playQueue = useCallback(
    (tracks, startIndex = 0) => {
      if (!tracks?.length) return;
      const idx = Math.max(0, Math.min(startIndex, tracks.length - 1));
      shuffleHistoryRef.current = [];
      setQueue(tracks);
      setQueueIndex(idx);
      loadTrack(tracks[idx], true);
    },
    [loadTrack]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio.play().catch((e) => {
        console.warn("[Player] play() failed:", e.message);
      });
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const pickNextIndex = useCallback(() => {
    if (!queue.length) return -1;
    if (repeat === REPEAT.ONE) return queueIndex;
    if (shuffle) {
      if (queue.length === 1) return 0;
      let n;
      do { n = Math.floor(Math.random() * queue.length); } while (n === queueIndex);
      return n;
    }
    const n = queueIndex + 1;
    if (n >= queue.length) return repeat === REPEAT.ALL ? 0 : -1;
    return n;
  }, [queue, queueIndex, repeat, shuffle]);

  const next = useCallback(() => {
    const n = pickNextIndex();
    if (n === -1) {
      // End of queue, no repeat — pause
      audioRef.current?.pause();
      setCurrentTime(0);
      return;
    }
    if (shuffle && queueIndex >= 0) shuffleHistoryRef.current.push(queueIndex);
    setQueueIndex(n);
    loadTrack(queue[n], true);
  }, [pickNextIndex, queue, queueIndex, shuffle, loadTrack]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    // If we're more than 3s in, just restart the current track
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    let prevIdx;
    if (shuffle && shuffleHistoryRef.current.length) {
      prevIdx = shuffleHistoryRef.current.pop();
    } else {
      prevIdx = queueIndex - 1;
      if (prevIdx < 0) prevIdx = repeat === REPEAT.ALL ? queue.length - 1 : 0;
    }
    if (prevIdx < 0 || prevIdx >= queue.length) return;
    setQueueIndex(prevIdx);
    loadTrack(queue[prevIdx], true);
  }, [queue, queueIndex, repeat, shuffle, loadTrack]);

  const seek = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!audio || !isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(audio.duration || seconds, seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((v) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (clamped > 0) {
      lastVolumeRef.current = clamped;
      if (muted) setMuted(false);
    }
    if (audioRef.current) audioRef.current.volume = toAudioVolume(clamped);
  }, [muted]);

  const toggleMute = useCallback(() => {
    if (muted) {
      setMuted(false);
      const restore = lastVolumeRef.current || 0.5;
      setVolumeState(restore);
      if (audioRef.current) audioRef.current.volume = toAudioVolume(restore);
    } else {
      setMuted(true);
      if (volume > 0) lastVolumeRef.current = volume;
      if (audioRef.current) audioRef.current.volume = 0;
    }
  }, [muted, volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => !s);
    shuffleHistoryRef.current = [];
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === REPEAT.OFF ? REPEAT.ALL : r === REPEAT.ALL ? REPEAT.ONE : REPEAT.OFF));
  }, []);

  // ─── Wire <audio> events to state ────────────────────────────────────────
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = toAudioVolume(volume);
    audio.preload = "metadata";

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTime = () => setCurrentTime(audio.currentTime);
    const onMeta = () => setDuration(audio.duration || 0);
    const onProgress = () => {
      try {
        if (audio.buffered.length) {
          setBuffered(audio.buffered.end(audio.buffered.length - 1));
        }
      } catch {}
    };
    const onEnded = () => {
      // Use a ref-free approach: read current state from refs
      // Because `next` is a closure, schedule via microtask
      Promise.resolve().then(() => nextRef.current?.());
    };
    const onError = () => {
      const err = audio.error;
      console.error("[Player] <audio> error:", err);
      setError(err ? `Audio error (code ${err.code})` : "Audio error");
      setIsPlaying(false);
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("progress", onProgress);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("progress", onProgress);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // mount once

  // Keep latest `next` callable from the (mount-once) `ended` listener
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; }, [next]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  // ─── Keyboard shortcuts (Space, ←, →) ────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || e.target?.isContentEditable) return;
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight" && e.shiftKey) {
        next();
      } else if (e.key === "ArrowLeft" && e.shiftKey) {
        previous();
      } else if (e.key === "ArrowRight") {
        seek(currentTime + 5);
      } else if (e.key === "ArrowLeft") {
        seek(currentTime - 5);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, next, previous, seek, currentTime]);

  const value = useMemo(
    () => ({
      // state
      currentTrack, queue, queueIndex,
      isPlaying, loading, error,
      currentTime, duration, buffered,
      volume, muted, shuffle, repeat,
      REPEAT,
      // actions
      playTrack, playQueue, togglePlay,
      next, previous, seek,
      setVolume, toggleMute,
      toggleShuffle, cycleRepeat,
    }),
    [
      currentTrack, queue, queueIndex,
      isPlaying, loading, error,
      currentTime, duration, buffered,
      volume, muted, shuffle, repeat,
      playTrack, playQueue, togglePlay,
      next, previous, seek,
      setVolume, toggleMute, toggleShuffle, cycleRepeat,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {/* The single hidden <audio> element for the entire app */}
      <audio ref={audioRef} preload="metadata" />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}
