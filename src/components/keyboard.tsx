"use client";
import { useState } from "react";
import { useAudio } from "@/contexts/AudioContext";
import clsx from "clsx";

// Helper: Generate note names for an octave range
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function generateNotes(startOctave: number, endOctave: number) {
  const notes: string[] = [];
  for (let octave = startOctave; octave <= endOctave; octave++) {
    for (const note of NOTES) {
      notes.push(`${note}${octave}`);
    }
  }
  return notes;
}

interface KeyboardProps {
  startOctave?: number; // default 3
  endOctave?: number; // default 4
  instrumentId?: string; // default "audition"
}

export default function Keyboard({
  startOctave = 3,
  endOctave = 4,
  instrumentId = "audition",
}: KeyboardProps) {
  const { playNote } = useAudio();
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());

  const handleNoteOn = (note: string) => {
    playNote(note, instrumentId);
    setActiveNotes((prev) => new Set(prev).add(note));
  };

  const handleNoteOff = (note: string) => {
    setActiveNotes((prev) => {
      const copy = new Set(prev);
      copy.delete(note);
      return copy;
    });
  };

  const allNotes = generateNotes(startOctave, endOctave);

  return (
    <div className="flex select-none">
      {allNotes.map((note) => {
        const isSharp = note.includes("#");
        const isActive = activeNotes.has(note);

        return (
          <div
            key={note}
            onMouseDown={() => handleNoteOn(note)}
            onMouseUp={() => handleNoteOff(note)}
            onMouseLeave={() => handleNoteOff(note)}
            className={clsx(
              "relative cursor-pointer",
              isSharp
                ? // Black keys
                  "w-6 h-28 z-10 bg-black border border-gray-800 absolute top-0 -translate-x-1/2"
                : // White keys
                  "w-10 h-40 bg-white border-r border-gray-400 flex-shrink-0",
              isActive && (isSharp ? "bg-gray-600" : "bg-gray-200")
            )}
          />
        );
      })}
    </div>
  );
}
