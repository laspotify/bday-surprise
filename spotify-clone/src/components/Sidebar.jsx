import React, { useMemo, useState } from "react";
import {
  Home,
  Search,
  Library,
  Plus,
  Heart,
  Download,
  Music2,
  Trash2,
  Upload,
  Play,
  Pause,
  Volume2,
} from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { formatDuration } from "../lib/audioMeta.js";

const NAV = [
  { icon: Home, label: "Home", active: true },
  { icon: Search, label: "Search" },
  { icon: Library, label: "Your Library" },
];

const PINNED = [
  { name: "Liked Songs", count: 348, gradient: "from-indigo-500 to-sky-300", icon: Heart },
  { name: "Downloaded", count: 42, gradient: "from-emerald-500 to-teal-300", icon: Download },
];

const GRADIENTS = [
  "from-fuchsia-600 to-rose-400",
  "from-amber-500 to-orange-400",
  "from-violet-500 to-purple-400",
  "from-red-500 to-pink-400",
  "from-blue-500 to-cyan-400",
  "from-yellow-600 to-amber-400",
  "from-emerald-500 to-teal-300",
  "from-indigo-500 to-sky-300",
];
const gradientFor = (id) => GRADIENTS[(id ?? 0) % GRADIENTS.length];

export default function Sidebar({ onOpenImport }) {
  const { tracks, loading, removeTrack } = useLibrary();
  const { currentTrack, isPlaying, playQueue, togglePlay } = usePlayer();
  const [filter, setFilter] = useState("Local");

  const localCount = tracks.length;
  const list = useMemo(() => (filter === "Local" ? tracks : []), [filter, tracks]);

  const handlePlayTrack = (idx) => {
    const track = tracks[idx];
    if (!track) return;
    if (currentTrack?.id === track.id) {
      togglePlay();
    } else {
      // Seed the entire local library as the queue
      playQueue(tracks, idx);
    }
  };

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-24 w-72 z-30 p-2 flex-col gap-2">
      {/* Brand + primary nav */}
      <div className="glass rounded-2xl px-3 py-4">
        <div className="flex items-center gap-2 px-3 pb-4">
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center shadow-lg shadow-brand/30">
            <Music2 className="w-5 h-5 text-black" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-bold tracking-tight">Sonance</span>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ icon: Icon, label, active }) => (
            <button
              key={label}
              className={`flex items-center gap-4 px-3 py-2.5 rounded-lg transition-colors text-sm font-semibold ${
                active
                  ? "text-white bg-white/5"
                  : "text-text-secondary hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Library */}
      <div className="glass rounded-2xl flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3 text-text-secondary">
            <Library className="w-5 h-5" />
            <span className="text-sm font-semibold text-white">Your Library</span>
          </div>
          <button
            onClick={onOpenImport}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-text-secondary hover:text-white transition"
            aria-label="Import music"
            title="Import music"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
          {[
            { key: "Local", label: `Local (${localCount})` },
            { key: "Playlists", label: "Playlists" },
            { key: "Albums", label: "Albums" },
            { key: "Artists", label: "Artists" },
          ].map((c) => (
            <button
              key={c.key}
              onClick={() => setFilter(c.key)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                filter === c.key
                  ? "bg-white text-black"
                  : "bg-white/5 text-text-secondary hover:bg-white/10 hover:text-white"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {filter !== "Local" &&
            PINNED.map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.name}
                  className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition"
                >
                  <div className={`w-12 h-12 rounded-md bg-gradient-to-br ${p.gradient} flex items-center justify-center shadow-md shrink-0`}>
                    <Icon className="w-5 h-5 text-white" fill="white" />
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="text-sm font-medium text-white truncate">{p.name}</div>
                    <div className="text-xs text-text-secondary truncate">Playlist · {p.count} songs</div>
                  </div>
                </button>
              );
            })}

          {filter === "Local" && (
            <>
              {loading && (
                <div className="px-3 py-4 text-xs text-text-secondary">Loading library…</div>
              )}

              {!loading && list.length === 0 && (
                <button
                  onClick={onOpenImport}
                  className="w-full mt-2 mx-1 p-4 rounded-xl border border-dashed border-white/10 hover:border-white/20 hover:bg-white/5 transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                      <Upload className="w-4 h-4 text-text-secondary" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Import your music</div>
                      <div className="text-xs text-text-secondary">Drop files or tap to browse</div>
                    </div>
                  </div>
                </button>
              )}

              {list.map((t, idx) => {
                const isCurrent = currentTrack?.id === t.id;
                const isThisPlaying = isCurrent && isPlaying;
                return (
                  <div
                    key={t.id}
                    className={`group flex items-center gap-3 p-2 rounded-lg transition ${
                      isCurrent ? "bg-white/[0.07]" : "hover:bg-white/5"
                    }`}
                  >
                    {/* Art with hover-play overlay */}
                    <button
                      onClick={() => handlePlayTrack(idx)}
                      className={`relative w-12 h-12 rounded-md bg-gradient-to-br ${gradientFor(t.id)} flex items-center justify-center shadow-md shrink-0 group/art`}
                      aria-label={isThisPlaying ? `Pause ${t.title}` : `Play ${t.title}`}
                    >
                      <Music2 className="w-5 h-5 text-white/90 transition-opacity group-hover/art:opacity-0" />
                      <div className="absolute inset-0 rounded-md bg-black/50 flex items-center justify-center opacity-0 group-hover/art:opacity-100 transition-opacity">
                        {isThisPlaying ? (
                          <Pause className="w-4 h-4 text-white" fill="white" />
                        ) : (
                          <Play className="w-4 h-4 text-white translate-x-[1px]" fill="white" />
                        )}
                      </div>
                    </button>

                    <button
                      onClick={() => handlePlayTrack(idx)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className={`text-sm font-medium truncate flex items-center gap-1.5 ${
                        isCurrent ? "text-brand" : "text-white"
                      }`}>
                        {isThisPlaying && (
                          <PlayingBars />
                        )}
                        <span className="truncate">{t.title}</span>
                      </div>
                      <div className="text-xs text-text-secondary truncate">
                        {t.artist} · {formatDuration(t.duration)}
                      </div>
                    </button>

                    <button
                      onClick={(e) => { e.stopPropagation(); removeTrack(t.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-text-secondary hover:text-red-400 hover:bg-white/5 transition"
                      aria-label={`Remove ${t.title}`}
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

/** Tiny CSS-only "now playing" equalizer animation */
function PlayingBars() {
  return (
    <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden>
      <span className="w-[2px] bg-brand rounded-sm animate-eq1" />
      <span className="w-[2px] bg-brand rounded-sm animate-eq2" />
      <span className="w-[2px] bg-brand rounded-sm animate-eq3" />
    </span>
  );
}
