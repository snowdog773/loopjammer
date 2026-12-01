"use client";
import { useState } from "react";
import StereoVuMeter from "./StereoVuMeter";
import { useAudio } from "@/contexts/AudioContext"; // adjust the path as needed

export default function MasterChannelStrip() {
  const { panVolMaster } = useAudio();
  const [volume, setVolume] = useState(0);
  const [pan, setPan] = useState(0);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    panVolMaster(pan, newVolume);
  };

  const handlePanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPan = parseFloat(e.target.value);
    setPan(newPan);
    panVolMaster(newPan, volume);
  };

  return (
    <section
      aria-label="Master channel"
      className="flex min-w-[16rem] items-center gap-3 rounded border border-border bg-card px-2.5 py-2"
    >
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="text-[9px] font-semibold tracking-[0.12em] text-muted-foreground">
            MASTER
          </h2>
          <StereoVuMeter />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-1.5 text-[9px] text-muted-foreground">
            <span>VOL</span>
            <span className="text-right tabular-nums text-foreground">
              {volume.toFixed(0)} dB
            </span>
            <input
              aria-label="Master volume"
              type="range"
              min={-96}
              max={0}
              step={0.1}
              value={volume}
              onChange={handleVolumeChange}
              className="col-span-2 h-3 w-full accent-primary"
            />
          </label>
          <label className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-1.5 text-[9px] text-muted-foreground">
            <span>PAN</span>
            <span className="text-right tabular-nums text-foreground">
              {pan < 0
                ? `L${Math.abs(pan).toFixed(1)}`
                : pan > 0
                  ? `R${pan.toFixed(1)}`
                  : "C"}
            </span>
            <input
              aria-label="Master pan"
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={pan}
              onChange={handlePanChange}
              className="col-span-2 h-3 w-full accent-primary"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
