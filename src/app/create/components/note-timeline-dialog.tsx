"use client";

import { useEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";
import {
  getTrackClips,
  TICKS_PER_QUARTER_NOTE,
  type ProjectDocument,
  type NoteEvent,
  type TickRange,
  type Track,
  type TrackClip,
} from "@/lib/daw/projectModel";
import { useAudio } from "@/contexts/AudioContext";
import { StudioDialog } from "./studio-dialog";

interface NoteTimelineDialogProps {
  song: ProjectDocument;
  track: Track;
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  startBar: number;
  clip: TrackClip | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLoopRangeChange: (range: TickRange) => void;
  onSeek: (tick: number) => void;
  onSave: (track: Track) => Promise<boolean>;
}

const ROW_HEIGHT = 24;
const DEFAULT_LOW_NOTE = 48;
const DEFAULT_HIGH_NOTE = 83;
const NOTE_POSITIONS_PER_BAR = 32;
const MAX_PIXELS_PER_BEAT = 320;
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const NOTE_LENGTHS = [
  { label: "Thirty-second note", beats: 0.125 },
  { label: "Sixteenth note", beats: 0.25 },
  { label: "Eighth note", beats: 0.5 },
  { label: "Quarter note", beats: 1 },
  { label: "Half note", beats: 2 },
  { label: "Whole note", beats: 4 },
];

function formatNote(note: number): string {
  return `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`;
}

export function NoteTimelineDialog({
  song,
  track,
  timeSignature,
  startBar,
  clip,
  open,
  onOpenChange,
  onLoopRangeChange,
  onSeek,
  onSave,
}: NoteTimelineDialogProps) {
  const { isPlaying, playSong, stopPlayback } = useAudio();
  const [events, setEvents] = useState<NoteEvent[]>(() =>
    clip
      ? track.events.filter((event) => clip.eventIds.includes(event.id))
      : []
  );
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [newClipId] = useState(() => nanoid());
  const [pixelsPerBeat, setPixelsPerBeat] = useState(48);
  const [trailingBars, setTrailingBars] = useState(16);
  const [durationBeats, setDurationBeats] = useState(1);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const beatsPerBar =
    (timeSignature.numerator * 4) / timeSignature.denominator;
  const ticksPerBar = TICKS_PER_QUARTER_NOTE * beatsPerBar;
  const lastTick = events.reduce(
    (end, note) => Math.max(end, note.startTick + note.durationTicks),
    0
  );
  const contentBars = Math.max(
    1,
    Math.ceil(lastTick / ticksPerBar),
    startBar + 1
  );
  const bars = contentBars + trailingBars;
  const timelineWidth = Math.ceil(bars * beatsPerBar * pixelsPerBeat);
  const pixelsPerPosition =
    (beatsPerBar * pixelsPerBeat) / NOTE_POSITIONS_PER_BAR;

  useEffect(() => {
    const container = timelineScrollRef.current;
    if (!open || !container) return;

    const timelineWidth = Math.max(0, container.clientWidth - 48);
    const initialPixelsPerBeat = Math.min(
      MAX_PIXELS_PER_BEAT,
      Math.max(24, Math.round((timelineWidth * 0.82) / beatsPerBar / 4) * 4)
    );
    setPixelsPerBeat(initialPixelsPerBeat);
  }, [open, beatsPerBar]);

  useEffect(() => {
    if (open && timelineScrollRef.current) {
      timelineScrollRef.current.scrollLeft =
        startBar * beatsPerBar * pixelsPerBeat;
    }
  }, [open, startBar, beatsPerBar, pixelsPerBeat]);
  const handleTimelineScroll = () => {
    const container = timelineScrollRef.current;
    if (
      container &&
      container.scrollLeft + container.clientWidth >= container.scrollWidth - 200
    ) {
      setTrailingBars((current) => current + 16);
    }
  };
  const lowestEventNote = events.reduce(
    (lowest, note) => Math.min(lowest, note.note),
    DEFAULT_LOW_NOTE
  );
  const highestEventNote = events.reduce(
    (highest, note) => Math.max(highest, note.note),
    DEFAULT_HIGH_NOTE
  );
  const lowestNote = Math.max(
    0,
    Math.min(DEFAULT_LOW_NOTE, Math.floor(lowestEventNote / 12) * 12)
  );
  const highestNote = Math.min(
    127,
    Math.max(DEFAULT_HIGH_NOTE, Math.ceil((highestEventNote + 1) / 12) * 12 - 1)
  );
  const pitches = Array.from(
    { length: highestNote - lowestNote + 1 },
    (_, index) => highestNote - index
  );

  const handleGridClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const barWidth = beatsPerBar * pixelsPerBeat;
    const barIndex = Math.floor(x / barWidth);
    const positionInBar = Math.floor(
      ((x - barIndex * barWidth) / barWidth) * NOTE_POSITIONS_PER_BAR
    );
    const startTick =
      barIndex * ticksPerBar +
      Math.floor((positionInBar * ticksPerBar) / NOTE_POSITIONS_PER_BAR);
    const row = Math.floor((event.clientY - bounds.top) / ROW_HEIGHT);
    if (row < 0 || row >= pitches.length) {
      return;
    }
    const note = highestNote - row;
    if (startTick < 0 || startTick >= bars * ticksPerBar) {
      return;
    }

    const nextNote: NoteEvent = {
      id: nanoid(),
      note,
      velocity: 100,
      startTick,
      durationTicks: durationBeats * TICKS_PER_QUARTER_NOTE,
    };
    setEvents((current) => [...current, nextNote]);
  };

  const getUpdatedTrack = (): Track => {
    const trackClips = getTrackClips(track, ticksPerBar);
    const clipStartTick = clip?.startTick ?? startBar * ticksPerBar;
    const nextClips = trackClips.filter((item) => item.id !== clip?.id);
    if (events.length > 0) {
      const firstEventTick = events.reduce(
        (start, note) => Math.min(start, note.startTick),
        clipStartTick
      );
      const lastEventTick = events.reduce(
        (end, note) => Math.max(end, note.startTick + note.durationTicks),
        clipStartTick
      );
      const startTick = Math.min(
        clipStartTick,
        Math.floor(firstEventTick / ticksPerBar) * ticksPerBar
      );
      const updatedClip: TrackClip = {
        id: clip?.id ?? newClipId,
        startTick,
        endTick: Math.max(
          startTick + ticksPerBar,
          Math.ceil(lastEventTick / ticksPerBar) * ticksPerBar
        ),
        eventIds: events.map((note) => note.id),
      };
      nextClips.push(updatedClip);
    }
    const eventsOutsideClip = clip
      ? track.events.filter((event) => !clip.eventIds.includes(event.id))
      : track.events;
    return {
      ...track,
      events: [...eventsOutsideClip, ...events],
      clips: nextClips,
    };
  };

  const handlePlayLoop = async () => {
    const updatedTrack = getUpdatedTrack();
    const activeClip = updatedTrack.clips?.find(
      (item) => item.id === (clip?.id ?? newClipId)
    );
    const startTick =
      activeClip?.startTick ?? clip?.startTick ?? startBar * ticksPerBar;
    const range: TickRange = {
      startTick,
      endTick:
        activeClip?.endTick ??
        clip?.endTick ??
        startTick + ticksPerBar,
    };
    const previewClip: TrackClip = activeClip ?? {
      id: clip?.id ?? newClipId,
      startTick: range.startTick,
      endTick: range.endTick,
      eventIds: [],
    };
    const previewTrack: Track = {
      ...updatedTrack,
      clips: [
        ...(updatedTrack.clips ?? []).filter(
          (item) => item.id !== previewClip.id
        ),
        previewClip,
      ],
    };
    const previewSong: ProjectDocument = {
      ...song,
      tracks: song.tracks.map((songTrack) =>
        songTrack.id === previewTrack.id ? previewTrack : songTrack
      ),
    };

    setPlaybackError(null);
    onLoopRangeChange(range);
    onSeek(range.startTick);
    try {
      await playSong(previewSong);
    } catch (error) {
      setPlaybackError(
        error instanceof Error ? error.message : "Could not play this section."
      );
    }
  };

  const handleSave = async () => {
    if (events.length === 0 && !clip) {
      onOpenChange(false);
      return;
    }
    if (await onSave(getUpdatedTrack())) {
      onOpenChange(false);
    }
  };

  return (
    <StudioDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Notes · ${track.name}`}
      description="Click a pitch and beat to add a note. Click a note to remove it."
      className="h-[92vh] w-[96vw] md:w-[min(96vw,100rem)]"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">

        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-xs">
            Length
            <select
              className="h-7 rounded border border-input bg-background px-2 text-xs outline-none focus:border-primary"
              value={durationBeats}
              onChange={(event) => setDurationBeats(Number(event.target.value))}
            >
              {NOTE_LENGTHS.map(({ label, beats }) => (
                <option key={beats} value={beats}>
                  {label}
                </option>
              ))}
            </select>
          </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="h-7 rounded bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                onClick={() => void handlePlayLoop()}
              >
                Play loop
              </button>
              <button
                type="button"
                className="h-7 rounded border border-border px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted disabled:opacity-40"
                onClick={stopPlayback}
                disabled={!isPlaying}
              >
                Stop
              </button>
            </div>
          <label className="flex min-w-48 items-center gap-2 text-xs">
            Zoom
            <input
              aria-label="Timeline zoom"
              className="w-full accent-primary"
              type="range"
              min={24}
              max={MAX_PIXELS_PER_BEAT}
              step={4}
              value={pixelsPerBeat}
              onChange={(event) => setPixelsPerBeat(Number(event.target.value))}
            />
          </label>
          <span className="text-xs text-muted-foreground">
            {timeSignature.numerator}/{timeSignature.denominator} time
          </span>
          <span className="text-xs text-muted-foreground">
            {NOTE_POSITIONS_PER_BAR} note positions/bar
          </span>
        </div>
        {playbackError && (
          <p className="shrink-0 text-xs text-destructive" role="alert">
            {playbackError}
          </p>
        )}

        <div
          ref={timelineScrollRef}
          className="min-h-0 flex-1 overflow-auto rounded border border-border bg-background"
          aria-label="Scrollable note timeline"
          onScroll={handleTimelineScroll}
        >
          <div className="flex w-max">
            <div className="sticky left-0 z-20 w-12 shrink-0 border-r bg-background">
              <div className="sticky top-0 z-30 flex h-7 items-center justify-center border-b border-border bg-muted text-[9px] font-medium text-muted-foreground">
                Key
              </div>
              {pitches.map((pitch) => (
                <div
                  key={pitch}
                  className={`flex items-center justify-center border-b text-[10px] ${
                    pitch % 12 === 0
                      ?                       "bg-muted/70 font-semibold text-foreground"
                      : "text-muted-foreground"
                  }`}
                  style={{ height: ROW_HEIGHT }}
                >
                  {formatNote(pitch)}
                </div>
              ))}
            </div>

            <div>
              <div
                className="sticky top-0 z-10 flex h-7 border-b border-border bg-muted"
                style={{ width: timelineWidth }}
              >
                {Array.from({ length: bars }, (_, index) => (
                  <div
                    key={index}
                    className="shrink-0 border-r border-border px-2 py-1 text-[10px] font-medium text-muted-foreground"
                    style={{ width: beatsPerBar * pixelsPerBeat }}
                  >
                    Bar {index + 1}
                  </div>
                ))}
              </div>

              <div
                role="group"
                aria-label="Piano roll. Click a pitch and beat to add a note."
                className="relative cursor-crosshair"
                style={{
                  width: timelineWidth,
                  height: pitches.length * ROW_HEIGHT,
                  backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent ${Math.max(
                    0,
                    pixelsPerPosition - 1
                  )}px, var(--border) ${Math.max(
                    0,
                    pixelsPerPosition - 1
                  )}px, var(--border) ${pixelsPerPosition}px), repeating-linear-gradient(to right, transparent 0, transparent ${
                    pixelsPerBeat - 1
                  }px, var(--border) ${pixelsPerBeat - 1}px, var(--border) ${pixelsPerBeat}px), repeating-linear-gradient(to right, transparent 0, transparent ${
                    beatsPerBar * pixelsPerBeat - 2
                  }px, var(--border) ${
                    beatsPerBar * pixelsPerBeat - 2
                  }px, var(--border) ${
                    beatsPerBar * pixelsPerBeat
                  }px), repeating-linear-gradient(to bottom, transparent 0, transparent ${
                    ROW_HEIGHT - 1
                  }px, var(--border) ${ROW_HEIGHT - 1}px, var(--border) ${ROW_HEIGHT}px)`,
                }}
                onClick={handleGridClick}
              >
                {events.map((note) => {
                  const left =
                    (note.startTick / TICKS_PER_QUARTER_NOTE) *
                    pixelsPerBeat;
                  const top = (highestNote - note.note) * ROW_HEIGHT;
                  const width = Math.max(
                    (note.durationTicks / TICKS_PER_QUARTER_NOTE) *
                      pixelsPerBeat,
                    12
                  );
                  const beat = Math.floor(
                    note.startTick / TICKS_PER_QUARTER_NOTE
                  );
                  const barNumber = Math.floor(beat / beatsPerBar) + 1;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      className="absolute z-[1] h-[22px] overflow-hidden rounded-sm border border-primary/70 bg-primary px-1 text-left text-[10px] leading-5 text-primary-foreground shadow-sm"
                      style={{ left, top, width }}
                      aria-label={`Remove ${formatNote(note.note)} note, bar ${barNumber}`}
                      title={`${formatNote(note.note)} · bar ${barNumber} · click to remove`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setEvents((current) =>
                          current.filter((item) => item.id !== note.id)
                        );
                      }}
                    >
                      {formatNote(note.note)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            className="h-8 rounded border border-border px-3 text-xs font-medium text-muted-foreground hover:bg-muted"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="h-8 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            onClick={() => void handleSave()}
          >
            Use notes
          </button>
        </footer>
      </div>
    </StudioDialog>
  );
}
