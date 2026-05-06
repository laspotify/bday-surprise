import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  Music,
  FolderOpen,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { detectDeviceType } from "../utils/deviceDetection.js";
import { formatBytes } from "../lib/audioMeta.js";

export default function FileImporter({ compact = false }) {
  const { importFiles, importing, progress, storage, error, dbStatus } =
    useLibrary();
  const [device, setDevice] = useState("desktop");
  const [hover, setHover] = useState(false);
  const [justAdded, setJustAdded] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => setDevice(detectDeviceType()), []);

  const onPick = useCallback(
    async (files) => {
      const { added } = await importFiles(files);
      if (added > 0) {
        setJustAdded(added);
        setTimeout(() => setJustAdded(0), 2400);
      }
    },
    [importFiles]
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setHover(false);
      const files = e.dataTransfer?.files;
      if (files?.length) onPick(files);
    },
    [onPick]
  );

  const isMobile = device === "mobile" || device === "tablet";

  return (
    <div className="space-y-3">
      {/* Sandbox / IDB warning */}
      {!dbStatus.ok && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-amber-100">
              IndexedDB is unavailable in this context
            </div>
            <div className="opacity-80">
              {dbStatus.reason}. Open this page in a real browser tab (not a
              sandboxed iframe) for persistence to work.
            </div>
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => {
          if (isMobile) return;
          e.preventDefault();
          setHover(true);
        }}
        onDragLeave={(e) => {
          if (isMobile) return;
          if (e.currentTarget.contains(e.relatedTarget)) return;
          setHover(false);
        }}
        onDrop={onDrop}
        className={`relative rounded-2xl border-2 border-dashed transition-all ${
          hover
            ? "border-brand bg-brand/10 scale-[1.01]"
            : "border-white/10 bg-white/[0.03]"
        } ${compact ? "p-4" : "p-6 sm:p-10"}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) onPick(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="flex flex-col items-center text-center gap-3">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              hover ? "bg-brand text-black" : "bg-white/5 text-white/80"
            } transition-colors`}
          >
            {importing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : justAdded > 0 ? (
              <CheckCircle2 className="w-6 h-6 text-brand" />
            ) : isMobile ? (
              <Music className="w-6 h-6" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>

          {importing ? (
            <>
              <h3 className="text-lg font-bold">Importing…</h3>
              <p className="text-sm text-text-secondary">
                {progress.done} of {progress.total} files
              </p>
              {progress.current && (
                <p className="text-xs text-text-muted truncate max-w-xs">
                  {progress.current}
                </p>
              )}
              <div className="w-full max-w-xs h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-brand transition-all"
                  style={{
                    width: `${
                      progress.total
                        ? (progress.done / progress.total) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </>
          ) : justAdded > 0 ? (
            <>
              <h3 className="text-lg font-bold">
                Added {justAdded} song{justAdded === 1 ? "" : "s"}
              </h3>
              <p className="text-sm text-text-secondary">
                Saved to your local library.
              </p>
            </>
          ) : isMobile ? (
            <>
              <h3 className="text-lg font-bold">Add music from your device</h3>
              <p className="text-sm text-text-secondary max-w-sm">
                Choose audio files — they'll be saved locally and persist across
                sessions.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-lg font-bold">
                {hover ? "Drop to import" : "Drag & drop your music here"}
              </h3>
              <p className="text-sm text-text-secondary max-w-sm">
                MP3, M4A, AAC, OGG, FLAC — files are stored privately in this
                browser via IndexedDB.
              </p>
            </>
          )}

          {!importing && (
            <button
              onClick={() => inputRef.current?.click()}
              className="mt-1 inline-flex items-center gap-2 bg-white text-black font-semibold px-5 py-2.5 rounded-full hover:scale-[1.03] active:scale-[0.98] transition"
            >
              <FolderOpen className="w-4 h-4" />
              {isMobile ? "Choose files" : "Browse files"}
            </button>
          )}

          {error && !importing && (
            <p className="text-xs text-red-400 max-w-sm">⚠️ {error}</p>
          )}

          {storage && !importing && (
            <p className="text-[11px] text-text-muted mt-1">
              Local storage: {formatBytes(storage.usageMB * 1024 * 1024)} of{" "}
              {formatBytes(storage.quotaMB * 1024 * 1024)} used
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
