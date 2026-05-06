import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  addTrack,
  deleteTrack,
  getAllTracks,
  clearAll,
  getStorageEstimate,
} from "../lib/musicDB.js";
import {
  isAudioFile,
  parseFilename,
  probeDuration,
  checkIndexedDB,
} from "../lib/audioMeta.js";

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, current: "" });
  const [storage, setStorage] = useState(null);
  const [error, setError] = useState(null);
  const [dbStatus, setDbStatus] = useState({ ok: true, reason: null });
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const list = await getAllTracks();
      if (!mounted.current) return;
      setTracks(list);
      setStorage(await getStorageEstimate());
    } catch (e) {
      console.error("[Library] refresh failed", e);
      setError(e.message || String(e));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    (async () => {
      const status = await checkIndexedDB();
      setDbStatus(status);
      if (!status.ok) {
        console.warn("[Library] IndexedDB unavailable:", status.reason);
      }
      await refresh();
      setLoading(false);
    })();

    const onChange = () => refresh();
    window.addEventListener("library:changed", onChange);
    return () => {
      mounted.current = false;
      window.removeEventListener("library:changed", onChange);
    };
  }, [refresh]);

  const importFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || []).filter(isAudioFile);
      if (!files.length) return { added: 0, skipped: 0 };

      console.log(`[Library] Importing ${files.length} file(s)…`);
      setImporting(true);
      setProgress({ done: 0, total: files.length, current: files[0]?.name || "" });
      setError(null);

      let added = 0;
      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          setProgress({ done: i, total: files.length, current: file.name });
          const t0 = performance.now();
          try {
            const { title, artist } = parseFilename(file.name);
            console.log(`[Library] (${i + 1}/${files.length}) probing ${file.name}…`);
            const duration = await probeDuration(file);
            console.log(
              `[Library]   ↳ duration=${duration.toFixed(2)}s in ${(performance.now() - t0).toFixed(0)}ms`
            );
            const id = await addTrack({
              name: file.name,
              title,
              artist,
              type: file.type || "audio/mpeg",
              size: file.size,
              duration,
              addedAt: Date.now(),
              blob: file,
            });
            console.log(`[Library]   ↳ saved with id=${id}`);
            added++;
          } catch (e) {
            console.error(`[Library] FAILED for ${file.name}:`, e);
            setError(`${file.name}: ${e.message || e}`);
          }
          setProgress({ done: i + 1, total: files.length, current: file.name });
        }
      } finally {
        // Guarantee we always reset, even if something throws above.
        setImporting(false);
        await refresh();
        window.dispatchEvent(new CustomEvent("library:changed"));
        console.log(`[Library] Done. Added ${added}/${files.length}`);
      }
      return { added, skipped: files.length - added };
    },
    [refresh]
  );

  const removeTrack = useCallback(
    async (id) => {
      await deleteTrack(id);
      await refresh();
      window.dispatchEvent(new CustomEvent("library:changed"));
    },
    [refresh]
  );

  const clearLibrary = useCallback(async () => {
    await clearAll();
    await refresh();
    window.dispatchEvent(new CustomEvent("library:changed"));
  }, [refresh]);

  const value = useMemo(
    () => ({
      tracks,
      loading,
      importing,
      progress,
      storage,
      error,
      dbStatus,
      importFiles,
      removeTrack,
      clearLibrary,
      refresh,
    }),
    [
      tracks,
      loading,
      importing,
      progress,
      storage,
      error,
      dbStatus,
      importFiles,
      removeTrack,
      clearLibrary,
      refresh,
    ]
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}
