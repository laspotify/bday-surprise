# Sonance — Premium Spotify Clone

## Phase 1 — UI Shell ✅
Sidebar · MainDisplay (glass + ambient gradient) · PlayerControls · OS-aware WelcomeScreen.

## Phase 2 — Data & Library ✅
Local audio import (drag-drop on desktop, native picker on mobile) → IndexedDB persistence → reactive sidebar.

## Phase 3 — Audio Engine ✅

### What's new

```
src/
├─ context/
│  └─ PlayerContext.jsx       # Single source of truth for playback
├─ components/
│  ├─ Scrubber.jsx            # Pointer + keyboard accessible slider
│  ├─ PlayerControls.jsx      # Wired transport + dual-scrubber bar
│  └─ Sidebar.jsx             # Tracks now clickable; "now playing" EQ animation
└─ App.jsx                    # Wraps tree in <PlayerProvider>
```

### Architecture: one `<audio>`, one source of truth

`PlayerProvider` renders **a single hidden `<audio>` element** at the bottom of the tree and owns all state. No multiple audio nodes, no fighting refs, no leaked blob URLs.

- **Loading**: when you play a track, we fetch the Blob from IDB (or use `track.blob` if already attached), `URL.createObjectURL` it, set `audio.src`, and revoke any previous URL.
- **Events**: `play`, `pause`, `timeupdate`, `loadedmetadata`, `durationchange`, `progress`, `ended`, `error` are all wired to React state. Every UI subscriber (sidebar, scrubber, transport) re-renders automatically.
- **Volume curve**: the public `setVolume(0..1)` applies a perceptual cube curve (`v ** 3`) before assigning to `audio.volume`. Linear sliders feel too aggressive at the top — cubing matches human loudness perception.
- **Cleanup**: blob URL is revoked on every track swap and on unmount.

### Public API

```js
const {
  // state
  currentTrack, queue, queueIndex,
  isPlaying, loading, error,
  currentTime, duration, buffered,
  volume, muted, shuffle, repeat, REPEAT,
  // actions
  playTrack(track, queue?),     // play one + optional queue context
  playQueue(tracks, idx),       // replace queue, start at idx
  togglePlay(),
  next(), previous(),           // prev restarts if t > 3s (Spotify-style)
  seek(seconds),
  setVolume(0..1), toggleMute(),
  toggleShuffle(), cycleRepeat(),
} = usePlayer();
```

### The Scrubber (`Scrubber.jsx`)

Used twice — for the timeline AND the volume slider — same component, same behavior:

- **Pointer**: `pointerdown` captures the pointer, `pointermove` updates a local `previewValue`, `pointerup` commits via `onSeek`. Audio events don't fight the drag because the scrubber holds its own preview while dragging.
- **Buffered fill**: thin paler bar shows `audio.buffered` end so users see how much has loaded.
- **Keyboard**: `←/→` step (5s for time, 5% for volume), `Home/End` jump to ends. Focus ring uses brand green.
- **Touch-safe**: `touch-action: none` so vertical scrolls don't fight horizontal drags on mobile.
- **ARIA**: full `role="slider"` + `aria-valuemin/max/now`.

### Wired transport

- **Play/Pause**: respects autoplay restrictions — if `audio.play()` is rejected, we leave it paused gracefully.
- **Next**: respects shuffle + repeat. Uses `pickNextIndex` which returns `-1` to signal "end of queue, no repeat" → pauses.
- **Previous**: if `currentTime > 3s`, restarts the track (Spotify behavior). Under shuffle, pops from a `_shuffleHistory` stack so back-button feels sensible.
- **Shuffle**: random next picks; resets history on toggle.
- **Repeat**: cycles `off → all → one`. Icon swaps to `Repeat1` for one-track repeat; the icon goes brand-green when active.
- **End-of-track**: `ended` event triggers `next()` automatically.

### Click-to-play in Sidebar

Each track row is clickable. We pass the **entire local library** as the queue starting at the clicked index, so prev/next traverses the whole library naturally. The currently-playing row gets:

- Brand-green title text
- Subtle background tint
- Animated 3-bar equalizer next to the title
- Hover-revealed Pause icon (since it's already playing)

### Keyboard shortcuts (global)

| Key | Action |
|---|---|
| `Space` | Play / pause |
| `←` / `→` | Seek ±5s |
| `Shift + ←` / `Shift + →` | Previous / next track |

(Disabled when focus is in an `<input>` or `[contenteditable]`.)

### Try it

- **`preview.html`** — fully working in vanilla JS with the same architecture. Real `<audio>`, real scrubber, real volume curve. Open it in a real browser tab (the in-app sandbox blocks IDB).
- **React app** — `npm install && npm run dev`, then http://localhost:5173.

## Next: Phase 4 ideas
- **Media Session API** — OS lock-screen + Bluetooth controls
- **Web Audio API** — crossfade, EQ, gapless playback, replay-gain
- **Real ID3 parsing** (`music-metadata-browser`) for cover art + tags
- **Queue panel** — drag-to-reorder, "Add to queue", "Play next"
- **Playlists** stored in IDB + smart playlists
