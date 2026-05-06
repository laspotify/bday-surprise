import React, { useCallback, useEffect, useRef, useState } from "react";

/**
 * Scrubber — accessible click + drag + keyboard slider with hover tooltip.
 *
 * While dragging we hold a "preview" value locally and DON'T commit until
 * pointer-up — this avoids fighting the audio element's `timeupdate` events.
 *
 * On hover (when not dragging) we show:
 *   - a translucent "hover-preview" fill from 0 → cursor position
 *   - a floating tooltip above the cursor with the formatted value
 *
 * Props:
 *   value           number   current value (e.g., currentTime)
 *   max             number   maximum (e.g., duration)
 *   buffered        number?  optional — paler fill (e.g., audio.buffered.end)
 *   onSeek          (v) => void   commit handler
 *   onPreview       (v) => void   optional live drag handler
 *   step            number   keyboard step (default 5)
 *   compact         boolean  thinner bar (used for volume)
 *   ariaLabel       string
 *   tooltipFormat   (v) => string   if provided, hover/drag shows tooltip
 */
export default function Scrubber({
  value = 0,
  max = 0,
  buffered = 0,
  onSeek,
  onPreview,
  step = 5,
  compact = false,
  ariaLabel = "Seek",
  tooltipFormat,
}) {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [previewValue, setPreviewValue] = useState(null);
  const [hoverValue, setHoverValue] = useState(null); // null = not hovering

  const displayValue = previewValue != null ? previewValue : value;
  const pct = max > 0 ? Math.max(0, Math.min(100, (displayValue / max) * 100)) : 0;
  const bufferedPct = max > 0 ? Math.max(0, Math.min(100, (buffered / max) * 100)) : 0;
  const hoverPct = hoverValue != null && max > 0
    ? Math.max(0, Math.min(100, (hoverValue / max) * 100))
    : null;

  const valueFromEvent = useCallback((clientX) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, ratio)) * max;
  }, [max]);

  const onPointerDown = useCallback((e) => {
    if (max <= 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = valueFromEvent(e.clientX);
    setDragging(true);
    setPreviewValue(v);
    setHoverValue(v);
    onPreview?.(v);
  }, [max, valueFromEvent, onPreview]);

  const onPointerMove = useCallback((e) => {
    if (max <= 0) return;
    const v = valueFromEvent(e.clientX);
    setHoverValue(v);
    if (dragging) {
      setPreviewValue(v);
      onPreview?.(v);
    }
  }, [dragging, max, valueFromEvent, onPreview]);

  const commit = useCallback(() => {
    if (!dragging) return;
    setDragging(false);
    if (previewValue != null) onSeek?.(previewValue);
    setPreviewValue(null);
  }, [dragging, previewValue, onSeek]);

  const onPointerUp = useCallback((e) => {
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    commit();
  }, [commit]);

  const onPointerLeave = useCallback(() => {
    if (!dragging) setHoverValue(null);
  }, [dragging]);

  const onKey = useCallback((e) => {
    if (max <= 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onSeek?.(Math.min(max, value + step));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onSeek?.(Math.max(0, value - step));
    } else if (e.key === "Home") {
      e.preventDefault(); onSeek?.(0);
    } else if (e.key === "End") {
      e.preventDefault(); onSeek?.(max);
    }
  }, [value, max, step, onSeek]);

  useEffect(() => {
    if (!dragging) return;
    const cancel = () => commit();
    window.addEventListener("pointercancel", cancel);
    return () => window.removeEventListener("pointercancel", cancel);
  }, [dragging, commit]);

  const showTooltip = tooltipFormat && hoverValue != null && max > 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max || 0}
      aria-valuenow={displayValue || 0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKey}
      className={`group relative flex-1 cursor-pointer select-none touch-none ${
        compact ? "h-1" : "h-1.5 hover:h-2"
      } rounded-full bg-white/15 outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-[height]`}
    >
      {/* Buffered */}
      {bufferedPct > 0 && (
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-white/20 pointer-events-none"
          style={{ width: `${bufferedPct}%` }}
        />
      )}

      {/* Hover preview fill (between current position and cursor) */}
      {hoverPct != null && !dragging && (
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-white/30 pointer-events-none transition-opacity"
          style={{ width: `${hoverPct}%` }}
        />
      )}

      {/* Played */}
      <div
        className={`absolute inset-y-0 left-0 rounded-full transition-colors pointer-events-none ${
          dragging || hoverValue != null ? "bg-brand" : "bg-white"
        }`}
        style={{ width: `${pct}%` }}
      />

      {/* Thumb at current playhead */}
      <div
        className={`absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow pointer-events-none transition-opacity ${
          dragging || hoverValue != null ? "opacity-100 scale-110" : "opacity-0"
        }`}
        style={{ left: `calc(${pct}% - 6px)` }}
      />

      {/* Hover tooltip */}
      {showTooltip && (
        <div
          className="absolute bottom-full mb-2 -translate-x-1/2 px-2 py-1 rounded-md bg-black/95 text-white text-[11px] font-semibold tabular-nums whitespace-nowrap pointer-events-none shadow-lg ring-1 ring-white/10 z-10"
          style={{ left: `${hoverPct}%` }}
        >
          {tooltipFormat(hoverValue)}
          {/* little caret */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/95" />
        </div>
      )}
    </div>
  );
}
