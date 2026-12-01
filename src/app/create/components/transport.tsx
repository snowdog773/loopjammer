"use client";

import { useCallback, useEffect, useRef } from "react";
import { useAudio } from "@/contexts/AudioContext";
import {
  TICKS_PER_QUARTER_NOTE,
  type ProjectDocument,
  type TickRange,
} from "@/lib/daw/projectModel";

interface TransportProps {
  song: ProjectDocument | null;
  loopRange: TickRange | null;
  disabled?: boolean;
  onError?: (error: string | null) => void;
  onClearLoop: () => void;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not play this song.";
}

export function Transport({
  song,
  loopRange,
  disabled = false,
  onError,
  onClearLoop,
}: TransportProps) {
  const {
    isPlaying,
    playSong,
    stopPlayback,
    skipToStart,
    skipToEnd,
  } = useAudio();
  const previousSong = useRef(song);
  const soloTrack = song?.tracks.find((track) => track.solo && !track.muted);
  const hasNotes = song?.tracks.some(
    (track) =>
      !track.muted &&
      (!soloTrack || track.id === soloTrack.id) &&
      track.events.length > 0
  );

  useEffect(() => {
    if (previousSong.current !== song && isPlaying) {
      stopPlayback();
    }
    previousSong.current = song;
  }, [isPlaying, song, stopPlayback]);

  const handlePlay = useCallback(async () => {
    if (!song) return;
    onError?.(null);
    try {
      await playSong(song);
    } catch (error) {
      onError?.(getErrorMessage(error));
    }
  }, [onError, playSong, song]);

  useEffect(() => {
    const handleSpacebar = (event: KeyboardEvent) => {
      if (
        (event.code !== "Space" && event.key !== " ") ||
        event.repeat ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !song ||
        !hasNotes ||
        disabled
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            "a, button, input, select, textarea, [role='dialog'], [contenteditable='true']"
          ))
      ) {
        return;
      }

      event.preventDefault();
      if (isPlaying) {
        stopPlayback();
      } else {
        void handlePlay();
      }
    };

    window.addEventListener("keydown", handleSpacebar);
    return () => window.removeEventListener("keydown", handleSpacebar);
  }, [disabled, handlePlay, hasNotes, isPlaying, song, stopPlayback]);

  const controlClass =
    "h-7 min-w-12 rounded border border-border px-2 text-[9px] font-semibold tracking-wide text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35";
  const ticksPerBar = song
    ? (TICKS_PER_QUARTER_NOTE * 4 * song.timeSignature.numerator) /
      song.timeSignature.denominator
    : TICKS_PER_QUARTER_NOTE * 4;
  const formatPosition = (tick: number) => {
    const bar = Math.floor(tick / ticksPerBar) + 1;
    const beat =
      Math.floor((tick % ticksPerBar) / TICKS_PER_QUARTER_NOTE) + 1;
    return `${bar}.${beat}`;
  };

  return (
    <section
      aria-label="Song transport"
      className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-y border-border bg-card/70 px-3 py-2"
    >
      <div className="flex items-center gap-1" role="group" aria-label="Playback controls">
        <button
          type="button"
          className={controlClass}
          aria-label="Skip to start"
          title="Skip to start"
          disabled={!song || disabled}
          onClick={skipToStart}
        >
          START
        </button>
        <button
          type="button"
          className={`${controlClass} border-primary/40 bg-primary/10 text-primary hover:bg-primary/20`}
          aria-label="Play song"
          title={hasNotes ? "Play song" : "Add notes before playing"}
          disabled={!song || !hasNotes || disabled || isPlaying}
          onClick={() => void handlePlay()}
        >
          PLAY
        </button>
        <button
          type="button"
          className={controlClass}
          aria-label="Stop playback"
          title="Stop playback"
          disabled={!song || disabled || !isPlaying}
          onClick={stopPlayback}
        >
          STOP
        </button>
        <button
          type="button"
          className={controlClass}
          aria-label="Skip to song end"
          title="Skip to song end"
          disabled={!song || disabled}
          onClick={() => song && skipToEnd(song)}
        >
          END
        </button>
        <button
          type="button"
          className={controlClass}
          aria-label="Record (coming soon)"
          title="Recording is coming soon"
          disabled
        >
          REC
        </button>
      </div>

      <div className="flex items-center gap-4 text-[10px]">
        <span className="min-w-12 text-muted-foreground" aria-live="polite">
          {isPlaying ? "Playing" : "Stopped"}
        </span>
        <span className="font-semibold tabular-nums">
          {song ? `${song.tempoBpm} BPM` : "— BPM"}
        </span>
        <span className="font-semibold tabular-nums">
          {song
            ? `${song.timeSignature.numerator}/${song.timeSignature.denominator}`
            : "—"}
        </span>
        {loopRange && (
          <div className="flex items-center gap-1.5 border-l border-border pl-3">
            <span className="font-semibold text-primary">
              LOOP {formatPosition(loopRange.startTick)}–
              {formatPosition(loopRange.endTick)}
            </span>
            <button
              type="button"
              className="rounded px-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
              aria-label="Clear loop selection"
              title="Clear loop selection"
              onClick={onClearLoop}
              disabled={disabled}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
