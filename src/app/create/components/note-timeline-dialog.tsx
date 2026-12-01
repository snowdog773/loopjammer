"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import type { NoteEvent, Track } from "@/lib/daw/projectModel";
import { TICKS_PER_QUARTER_NOTE } from "@/lib/daw/projectModel";
import { StudioDialog } from "./studio-dialog";

interface NoteTimelineDialogProps {
  track: Track;
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (track: Track) => Promise<boolean>;
}

const ROW_HEIGHT = 24;
const DEFAULT_LOW_NOTE = 48;
const DEFAULT_HIGH_NOTE = 83;
const MAX_VISIBLE_BARS = 64;
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const NOTE_LENGTHS = [
  { label: "Eighth note", beats: 0.5 },
  { label: "Quarter note", beats: 1 },
  { label: "Half note", beats: 2 },
  { label: "Whole note", beats: 4 },
];

function formatNote(note: number): string {
  return `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`;
}

export function NoteTimelineDialog({
  track,
  timeSignature,
  open,
  onOpenChange,
  onSave,
}: NoteTimelineDialogProps) {
  const [events, setEvents] = useState<NoteEvent[]>(track.events);
  const [pixelsPerBeat, setPixelsPerBeat] = useState(48);
  const [durationBeats, setDurationBeats] = useState(1);
  const beatsPerBar =
    (timeSignature.numerator * 4) / timeSignature.denominator;
  const ticksPerBar = TICKS_PER_QUARTER_NOTE * beatsPerBar;
  const lastTick = events.reduce(
    (end, note) => Math.max(end, note.startTick + note.durationTicks),
    0
  );
  const requestedBars = Math.max(4, Math.ceil(lastTick / ticksPerBar));
  const bars = Math.min(requestedBars, MAX_VISIBLE_BARS);
  const timelineWidth = Math.ceil(bars * beatsPerBar * pixelsPerBeat);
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
    const beat = Math.floor((event.clientX - bounds.left) / pixelsPerBeat);
    const row = Math.floor((event.clientY - bounds.top) / ROW_HEIGHT);
    if (row < 0 || row >= pitches.length) {
      return;
    }
    const note = highestNote - row;
    if (beat < 0 || beat * TICKS_PER_QUARTER_NOTE >= bars * ticksPerBar) {
      return;
    }

    const nextNote: NoteEvent = {
      id: nanoid(),
      note,
      velocity: 100,
      startTick: beat * TICKS_PER_QUARTER_NOTE,
      durationTicks: durationBeats * TICKS_PER_QUARTER_NOTE,
    };
    setEvents((current) => [...current, nextNote]);
  };

  const handleSave = async () => {
    if (await onSave({ ...track, events })) {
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
          <label className="flex min-w-48 items-center gap-2 text-xs">
            Zoom
            <input
              aria-label="Timeline zoom"
              className="w-full accent-primary"
              type="range"
              min={24}
              max={96}
              step={4}
              value={pixelsPerBeat}
              onChange={(event) => setPixelsPerBeat(Number(event.target.value))}
            />
          </label>
          <span className="text-xs text-muted-foreground">
            {timeSignature.numerator}/{timeSignature.denominator} time
          </span>
        </div>

        <div
          className="min-h-0 flex-1 overflow-auto rounded border border-border bg-background"
          aria-label="Scrollable note timeline"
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
                  backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent ${pixelsPerBeat - 1}px, var(--border) ${pixelsPerBeat - 1}px, var(--border) ${pixelsPerBeat}px), repeating-linear-gradient(to right, transparent 0, transparent ${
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

        {requestedBars > MAX_VISIBLE_BARS && (
          <p className="shrink-0 text-[10px] text-muted-foreground">
            The timeline is showing the first {MAX_VISIBLE_BARS} bars. Notes
            beyond that remain saved.
          </p>
        )}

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
