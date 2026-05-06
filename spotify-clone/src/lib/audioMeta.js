/**
 * Lightweight audio metadata helpers.
 * - parseFilename: derive {title, artist} from "Artist - Title.mp3" patterns
 * - probeDuration: load the file just enough to read its duration,
 *   with a hard timeout so a single bad file can never freeze import.
 */

const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i;

export function isAudioFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("audio/")) return true;
  return AUDIO_EXT.test(file.name || "");
}

export function parseFilename(filename = "") {
  const base = filename.replace(/\.[^.]+$/, "").trim();
  const m = base.split(/\s[-–—]\s/);
  if (m.length >= 2) {
    return { artist: m[0].trim(), title: m.slice(1).join(" - ").trim() };
  }
  return { artist: "Unknown Artist", title: base || "Untitled" };
}

/**
 * probeDuration — resolves with seconds, or 0 if unreadable.
 * IMPORTANT: hard 4s timeout. Some MP3s have malformed/missing headers
 * and never fire `loadedmetadata` OR `error`; without a timeout the
 * import loop would hang forever.
 */
export function probeDuration(blob, { timeoutMs = 4000 } = {}) {
  return new Promise((resolve) => {
    let url;
    let audio;
    let done = false;
    const finish = (d) => {
      if (done) return;
      done = true;
      try {
        if (url) URL.revokeObjectURL(url);
        if (audio) {
          audio.removeAttribute("src");
          audio.load();
        }
      } catch {}
      resolve(Number.isFinite(d) ? d : 0);
    };

    try {
      url = URL.createObjectURL(blob);
      audio = new Audio();
      audio.preload = "metadata";
      audio.addEventListener("loadedmetadata", () => finish(audio.duration));
      audio.addEventListener("error", () => finish(0));
      audio.src = url;
    } catch (e) {
      console.warn("[probeDuration] setup failed:", e);
      finish(0);
      return;
    }

    setTimeout(() => {
      if (!done) console.warn("[probeDuration] timeout — skipping duration");
      finish(0);
    }, timeoutMs);
  });
}

export function formatDuration(s) {
  if (!s || !isFinite(s)) return "—:—";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export function formatBytes(b) {
  if (!b) return "0 B";
  const k = 1024,
    units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(k)));
  return `${(b / Math.pow(k, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

/** Quick health check for IndexedDB — useful for sandboxed-iframe detection. */
export async function checkIndexedDB() {
  if (typeof indexedDB === "undefined") {
    return { ok: false, reason: "IndexedDB API not available" };
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    try {
      const req = indexedDB.open("__sonance_probe__", 1);
      req.onsuccess = () => {
        try { req.result.close(); indexedDB.deleteDatabase("__sonance_probe__"); } catch {}
        finish({ ok: true });
      };
      req.onerror = () =>
        finish({ ok: false, reason: req.error?.message || "open() failed" });
      req.onblocked = () => finish({ ok: false, reason: "open() blocked" });
      setTimeout(
        () => finish({ ok: false, reason: "open() timed out (sandboxed iframe?)" }),
        2000
      );
    } catch (e) {
      finish({ ok: false, reason: e.message || String(e) });
    }
  });
}
