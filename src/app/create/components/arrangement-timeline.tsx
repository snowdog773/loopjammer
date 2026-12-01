"use client";

import { useEffect, useRef, useState } from "react";
import { TrackRow } from "./track-row";
import type { AudioEngine } from "@/lib/audio/AudioEngine";
import {
  TICKS_PER_QUARTER_NOTE,
  type TickRange,
  type Track,
  type TrackClip,
} from "@/lib/daw/projectModel";

interface ArrangementTimelineProps {
  tracks: Track[];
  bars: number;
  ticksPerBar: number;
  disabled: boolean;
  loading: boolean;
  engine: AudioEngine | null;
  isPlaying: boolean;
  playheadTick: number;
  loopRange: TickRange | null;
  onSeek: (tick: number) => void;
  onPlayheadChange: (tick: number) => void;
  onLoopRangeChange: (range: TickRange | null) => void;
  onAddTrack: () => void;
  onEditTrack: (track: Track) => void;
  onEditNotes: (
    track: Track,
    startBar: number,
    clip: TrackClip | null
  ) => void;
  onRemoveTrack: (trackId: string) => void;
  onUpdateTrack: (track: Track) => Promise<boolean>;
}

interface RulerDrag {
  pointerId: number;
  startX: number;
  startTick: number;
  moved: boolean;
}

function clampTick(tick: number, totalTicks: number): number {
  return Math.max(0, Math.min(totalTicks, tick));
}

function tickToPercent(tick: number, totalTicks: number): number {
  return totalTicks > 0 ? (clampTick(tick, totalTicks) / totalTicks) * 100 : 0;
}

function snapTick(tick: number, mode: "floor" | "ceil" | "nearest"): number {
  const beat = tick / TICKS_PER_QUARTER_NOTE;
  const snapped =
    mode === "floor"
      ? Math.floor(beat)
      : mode === "ceil"
        ? Math.ceil(beat)
        : Math.round(beat);
  return snapped * TICKS_PER_QUARTER_NOTE;
}

export function ArrangementTimeline({
  tracks,
  bars,
  ticksPerBar,
  disabled,
  loading,
  engine,
  isPlaying,
  playheadTick,
  loopRange,
  onSeek,
  onPlayheadChange,
  onLoopRangeChange,
  onAddTrack,
  onEditTrack,
  onEditNotes,
  onRemoveTrack,
  onUpdateTrack,
}: ArrangementTimelineProps) {
  const [trailingBars, setTrailingBars] = useState(12);
  const timelineBars = bars + trailingBars;
  const totalTicks = timelineBars * ticksPerBar;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackHeaderRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const playheadLineRef = useRef<HTMLDivElement>(null);
  const playheadHandleRef = useRef<HTMLButtonElement>(null);
  const rulerDragRef = useRef<RulerDrag | null>(null);
  const playheadDragRef = useRef<number | null>(null);
  const [loopPreview, setLoopPreview] = useState<TickRange | null>(null);
  const [pixelsPerBar, setPixelsPerBar] = useState(160);
  const timelineWidth = timelineBars * pixelsPerBar;

  const handleTimelineScroll = () => {
    const container = scrollContainerRef.current;
    if (
      container &&
      container.scrollLeft + container.clientWidth >= container.scrollWidth - 200
    ) {
      setTrailingBars((current) => current + 16);
    }
  };

  const getTickAtClientX = (clientX: number): number => {
    const ruler = rulerRef.current;
    if (!ruler || totalTicks <= 0) return 0;
    const bounds = ruler.getBoundingClientRect();
    return clampTick(
      ((clientX - bounds.left) / bounds.width) * totalTicks,
      totalTicks
    );
  };

  useEffect(() => {
    if (!engine) return;

    const transport = engine.transport;
    const syncPosition = () => {
      const tick = transport.ticks;
      const left = `${tickToPercent(tick, totalTicks)}%`;
      if (playheadLineRef.current) {
        playheadLineRef.current.style.left = left;
      }
      if (playheadHandleRef.current) {
        playheadHandleRef.current.style.left = left;
      }
      onPlayheadChange(tick);
    };
    transport.on("stop", syncPosition);
    transport.on("pause", syncPosition);
    transport.on("ticks", syncPosition);
    if (!isPlaying) {
      return () => {
        transport.off("stop", syncPosition);
        transport.off("pause", syncPosition);
        transport.off("ticks", syncPosition);
      };
    }

    let frameId = 0;
    const updatePlayhead = () => {
      const left = `${tickToPercent(transport.ticks, totalTicks)}%`;
      if (playheadLineRef.current) {
        playheadLineRef.current.style.left = left;
      }
      if (playheadHandleRef.current) {
        playheadHandleRef.current.style.left = left;
      }
      frameId = requestAnimationFrame(updatePlayhead);
    };
    frameId = requestAnimationFrame(updatePlayhead);
    return () => {
      cancelAnimationFrame(frameId);
      transport.off("stop", syncPosition);
      transport.off("pause", syncPosition);
      transport.off("ticks", syncPosition);
    };
  }, [engine, isPlaying, onPlayheadChange, totalTicks]);

  const playheadPercent = tickToPercent(playheadTick, totalTicks);
  useEffect(() => {
    if (isPlaying) return;
    const left = `${playheadPercent}%`;
    if (playheadLineRef.current) {
      playheadLineRef.current.style.left = left;
    }
    if (playheadHandleRef.current) {
      playheadHandleRef.current.style.left = left;
    }
  }, [isPlaying, playheadPercent]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const handle = playheadHandleRef.current;
    if (!container || !handle) return;

    const containerBounds = container.getBoundingClientRect();
    const handleBounds = handle.getBoundingClientRect();
    const visibleTimelineLeft =
      trackHeaderRef.current?.getBoundingClientRect().right ??
      containerBounds.left + 240;
    const rightMargin = 24;
    if (handleBounds.left < visibleTimelineLeft) {
      container.scrollLeft -= visibleTimelineLeft - handleBounds.left + rightMargin;
    } else if (handleBounds.right > containerBounds.right - rightMargin) {
      container.scrollLeft +=
        handleBounds.right - containerBounds.right + rightMargin;
    }
  }, [playheadTick, timelineBars, pixelsPerBar]);

  const handleRulerPointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (disabled || event.button !== 0) return;
    const tick = getTickAtClientX(event.clientX);
    rulerDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startTick: tick,
      moved: false,
    };
    setLoopPreview(null);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleRulerPointerMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const drag = rulerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (Math.abs(event.clientX - drag.startX) > 5) {
      drag.moved = true;
      const currentTick = getTickAtClientX(event.clientX);
      const startTick = snapTick(
        Math.min(drag.startTick, currentTick),
        "floor"
      );
      const endTick = snapTick(
        Math.max(drag.startTick, currentTick),
        "ceil"
      );
      setLoopPreview({
        startTick,
        endTick: Math.max(startTick + TICKS_PER_QUARTER_NOTE, endTick),
      });
    }
  };

  const finishRulerDrag = (
    event: React.PointerEvent<HTMLDivElement>,
    cancelled = false
  ) => {
    const drag = rulerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    rulerDragRef.current = null;
    setLoopPreview(null);
    if (cancelled) return;

    const currentTick = getTickAtClientX(event.clientX);
    if (drag.moved) {
      const startTick = clampTick(
        snapTick(Math.min(drag.startTick, currentTick), "floor"),
        totalTicks
      );
      const endTick = clampTick(
        snapTick(Math.max(drag.startTick, currentTick), "ceil"),
        totalTicks
      );
      if (endTick - startTick >= TICKS_PER_QUARTER_NOTE) {
        onLoopRangeChange({ startTick, endTick });
      }
    } else {
      onSeek(clampTick(snapTick(currentTick, "nearest"), totalTicks));
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePlayheadPointerDown = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();
    playheadDragRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePlayheadPointerMove = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (playheadDragRef.current !== event.pointerId) return;
    onSeek(Math.round(clampTick(getTickAtClientX(event.clientX), totalTicks)));
  };

  const handlePlayheadPointerUp = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (playheadDragRef.current !== event.pointerId) return;
    handlePlayheadPointerMove(event);
    playheadDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const shownLoop = loopPreview ?? loopRange;
  const loopLeft = shownLoop
    ? tickToPercent(shownLoop.startTick, totalTicks)
    : 0;
  const loopRight = shownLoop
    ? tickToPercent(shownLoop.endTick, totalTicks)
    : 0;
  return (
    <section className="min-w-0 overflow-hidden rounded border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-3 py-2">
        <span className="text-[10px] text-muted-foreground">
          {timelineBars} bars · {tracks.length}{" "}
          {tracks.length === 1 ? "track" : "tracks"}
        </span>
        <label className="flex w-48 items-center gap-2 text-[10px] text-muted-foreground">
          Zoom
          <input
            aria-label="Song timeline zoom"
            className="min-w-0 flex-1 accent-primary"
            type="range"
            min={64}
            max={320}
            step={16}
            value={pixelsPerBar}
            onChange={(event) => setPixelsPerBar(Number(event.target.value))}
          />
          <span className="w-10 text-right tabular-nums">{pixelsPerBar}px</span>
        </label>
      </div>
      <div
        ref={scrollContainerRef}
        className="max-h-[calc(100vh-230px)] overflow-auto"
        onScroll={handleTimelineScroll}
      >
        <div
          className="relative"
          style={{
            width: `max(100%, calc(15rem + ${timelineWidth}px))`,
          }}
        >
          <div className="sticky top-0 z-30 grid grid-cols-[15rem_minmax(0,1fr)] border-b border-border bg-muted/40">
            <div
              ref={trackHeaderRef}
              className="sticky left-0 z-40 border-r border-border bg-muted/40 px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Tracks and mix
            </div>
            <div
              ref={rulerRef}
              className="relative grid min-h-8 touch-none select-none cursor-crosshair"
              style={{
                gridTemplateColumns: `repeat(${timelineBars}, minmax(0, 1fr))`,
              }}
              onPointerDown={handleRulerPointerDown}
              onPointerMove={handleRulerPointerMove}
              onPointerUp={(event) => finishRulerDrag(event)}
              onPointerCancel={(event) => finishRulerDrag(event, true)}
              aria-label="Timeline ruler. Click to move the playhead or drag to set a loop."
            >
              {Array.from({ length: timelineBars }, (_, index) => (
                <div
                  key={index}
                  className="pointer-events-none border-r border-border px-2 py-1.5 text-[10px] text-muted-foreground last:border-r-0"
                >
                  Bar {index + 1}
                </div>
              ))}
              <button
                ref={playheadHandleRef}
                type="button"
                className="absolute left-0 -top-0.5 z-30 h-3 w-3 -translate-x-1/2 cursor-grab touch-none rounded-full border-2 border-background bg-primary shadow-[0_0_8px_var(--primary)] active:cursor-grabbing"
                aria-label="Drag playhead"
                title="Drag to move the playhead"
                onPointerDown={handlePlayheadPointerDown}
                onPointerMove={handlePlayheadPointerMove}
                onPointerUp={handlePlayheadPointerUp}
                onPointerCancel={handlePlayheadPointerUp}
              />
            </div>
          </div>

            {loading ? (
              <div className="min-h-40 p-6 text-xs text-muted-foreground">
                Loading your song…
              </div>
            ) : tracks.length > 0 ? (
              tracks.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  bars={timelineBars}
                  ticksPerBar={ticksPerBar}
                  disabled={disabled}
                  onEdit={() => onEditTrack(track)}
                  onEditNotes={(startBar, clip) =>
                    onEditNotes(track, startBar, clip)
                  }
                  onRemove={() => onRemoveTrack(track.id)}
                  onUpdate={onUpdateTrack}
                />
              ))
            ) : (
              <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
                <div className="grid size-8 place-items-center rounded bg-primary/10 text-lg text-primary">
                  +
                </div>
                <h3 className="text-xs font-semibold">No tracks yet</h3>
                <p className="max-w-sm text-[10px] text-muted-foreground">
                  Add an instrument track to start building your song.
                </p>
                <button
                  type="button"
                  className="mt-1 h-7 rounded border border-border px-2.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={onAddTrack}
                  disabled={disabled}
                >
                  Add your first track
                </button>
              </div>
            )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-[15rem] right-0 top-0 z-10"
          >
            {shownLoop && (
              <div
                className="absolute bottom-0 top-0 border-x border-primary/40 bg-primary/10"
                style={{
                  left: `${loopLeft}%`,
                  width: `${Math.max(0, loopRight - loopLeft)}%`,
                }}
              />
            )}
            <div
              ref={playheadLineRef}
              className="absolute bottom-0 left-0 top-0 w-px bg-primary shadow-[0_0_6px_var(--primary)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
