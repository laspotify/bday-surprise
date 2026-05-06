import React, { useState } from "react";
import {
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  Repeat1,
  Heart,
  Mic2,
  ListMusic,
  Laptop2,
  Volume2,
  Volume1,
  VolumeX,
  Maximize2,
  Music2,
  Loader2,
} from "lucide-react";
import Scrubber from "./Scrubber.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { formatDuration } from "../lib/audioMeta.js";

const TRACK_GRADIENTS = [
  "from-fuchsia-600 via-rose-500 to-amber-400",
  "from-indigo-600 via-purple-500 to-pink-400",
  "from-emerald-500 via-teal-500 to-cyan-400",
  "from-blue-600 via-sky-500 to-cyan-300",
  "from-amber-500 via-orange-500 to-red-400",
  "from-violet-600 via-fuchsia-500 to-pink-400",
];
const gradientFor = (id) => TRACK_GRADIENTS[(id ?? 0) % TRACK_GRADIENTS.length];

const formatVolume = (v) => `${Math.round(v * 100)}%`;

export default function PlayerControls() {
  const {
    currentTrack, isPlaying, loading,
    currentTime, duration, buffered,
    volume, muted, shuffle, repeat, REPEAT,
    togglePlay, next, previous, seek,
    setVolume, toggleMute, toggleShuffle, cycleRepeat,
  } = usePlayer();

  const [liked, setLiked] = useState(false);
  const [scrubPreview, setScrubPreview] = useState(null);

  const hasTrack = !!currentTrack;
  const displayTime = scrubPreview != null ? scrubPreview : currentTime;

  const VolumeIcon = muted || volume === 0
    ? VolumeX
    : volume < 0.33
      ? Volume1
      : Volume2;

  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 h-24 px-2 pb-2">
      <div className="h-full glass-strong rounded-2xl shadow-2xl shadow-black/60 flex items-center px-4 gap-4">

        {/* ── Now playing ───────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 w-1/4 min-w-0">
          <div
            className={`w-14 h-14 rounded-md shrink-0 shadow-lg bg-gradient-to-br ${
              hasTrack ? gradientFor(currentTrack.id) : "from-neutral-700 to-neutral-900"
            } flex items-center justify-center`}
          >
            <Music2 className="w-5 h-5 text-white/70" />
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className="text-sm font-semibold truncate">
              {hasTrack ? currentTrack.title : "Nothing playing"}
            </div>
            <div className="text-xs text-text-secondary truncate">
              {hasTrack ? currentTrack.artist : "Pick a song from your library"}
            </div>
          </div>
          {hasTrack && (
            <button
              onClick={() => setLiked((v) => !v)}
              className="ml-2 text-text-secondary hover:text-white transition shrink-0"
              aria-label="Like"
            >
              <Heart
                className="w-4 h-4"
                fill={liked ? "#1ED760" : "none"}
                color={liked ? "#1ED760" : "currentColor"}
              />
            </button>
          )}
        </div>

        {/* ── Center: transport + scrubber (full available width) ───────── */}
        <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleShuffle}
              className={`transition ${shuffle ? "text-brand" : "text-text-secondary hover:text-white"}`}
              aria-label="Shuffle"
              title="Shuffle"
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              onClick={previous}
              disabled={!hasTrack}
              className="text-text-secondary hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Previous"
            >
              <SkipBack className="w-5 h-5" fill="currentColor" />
            </button>
            <button
              onClick={togglePlay}
              disabled={!hasTrack || loading}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" fill="black" />
              ) : (
                <Play className="w-4 h-4 translate-x-[1px]" fill="black" />
              )}
            </button>
            <button
              onClick={next}
              disabled={!hasTrack}
              className="text-text-secondary hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Next"
            >
              <SkipForward className="w-5 h-5" fill="currentColor" />
            </button>
            <button
              onClick={cycleRepeat}
              className={`transition ${repeat !== REPEAT.OFF ? "text-brand" : "text-text-secondary hover:text-white"}`}
              aria-label="Repeat"
              title={`Repeat: ${repeat}`}
            >
              {repeat === REPEAT.ONE ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Scrubber row — stretches full width of the center column */}
          <div className="flex items-center gap-3 w-full text-[11px] text-text-secondary tabular-nums">
            <span className="w-10 text-right shrink-0">{formatDuration(displayTime)}</span>
            <Scrubber
              value={currentTime}
              max={duration}
              buffered={buffered}
              onSeek={seek}
              onPreview={setScrubPreview}
              ariaLabel="Seek"
              tooltipFormat={formatDuration}
            />
            <span className="w-10 shrink-0">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* ── Right: extras + volume ────────────────────────────────────── */}
        <div className="hidden md:flex items-center gap-2 w-1/4 justify-end text-text-secondary">
          <IconBtn label="Lyrics"><Mic2 className="w-4 h-4" /></IconBtn>
          <IconBtn label="Queue"><ListMusic className="w-4 h-4" /></IconBtn>
          <IconBtn label="Devices"><Laptop2 className="w-4 h-4" /></IconBtn>

          <div className="flex items-center gap-2 w-32">
            <button
              onClick={toggleMute}
              className="hover:text-white transition shrink-0"
              aria-label={muted ? "Unmute" : "Mute"}
              title={muted ? "Unmute" : "Mute"}
            >
              <VolumeIcon className="w-4 h-4" />
            </button>
            <Scrubber
              value={muted ? 0 : volume}
              max={1}
              onSeek={setVolume}
              step={0.05}
              compact
              ariaLabel="Volume"
              tooltipFormat={formatVolume}
            />
          </div>

          <IconBtn label="Fullscreen"><Maximize2 className="w-4 h-4" /></IconBtn>
        </div>
      </div>
    </footer>
  );
}

function IconBtn({ children, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="p-1.5 rounded hover:text-white transition"
    >
      {children}
    </button>
  );
}
