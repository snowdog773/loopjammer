"use client";
import { useState, useEffect, use } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

import { useAudio } from "@/contexts/AudioContext";
import { set } from "mongoose";
import { Button } from "@/components/ui/button";
export default function Page() {
  const { playNote, createInstrument, removeInstrument } = useAudio();
  const instruments = useSelector((state: any) => state.engine.instruments);

  const handleClick = async () => {
    if (!instruments.find((e: any) => e.id === "audition")) {
      await createInstrument("fm-synth", {
        attack: 0.1,
        decay: 1,
        sustain: 1,
        release: 0.5,
        id: "audition",
      });
    }
    await playNote("C4", "audition");
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      {/* //container for an interactive piano keyboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-3xl p-6">
        <Card>
          <CardContent>
            <CardTitle>FM Synth</CardTitle>
            <Button onClick={handleClick}> Test Tone</Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
