"use client";
import { useState } from "react";
import StereoVuMeter from "./StereoVuMeter";
import { useAudio } from "@/contexts/AudioContext"; // adjust the path as needed

export default function MasterChannelStrip() {
  const { panVolMaster } = useAudio();
  const [volume, setVolume] = useState(0); // dB
  const [pan, setPan] = useState(0); // -1 (left) to 1 (right)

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
    <div className="flex flex-col items-center justify-center p-4 bg-gray-100 rounded-lg shadow-md space-y-4 w-60">
      <h2 className="text-lg font-semibold">Master</h2>

      <StereoVuMeter />

      <div className="w-full">
        <label className="block text-sm font-medium mb-1">Volume (dB)</label>
        <input
          type="range"
          min={-96}
          max={0}
          step={0.05}
          value={volume}
          onChange={handleVolumeChange}
          className="w-full"
        />
        <div className="text-center text-xs mt-1">{volume.toFixed(1)} dB</div>
      </div>

      <div className="w-full">
        <label className="block text-sm font-medium mb-1">Pan</label>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={pan}
          onChange={handlePanChange}
          className="w-full"
        />
        <div className="text-center text-xs mt-1">
          {pan < 0
            ? `L ${Math.abs(pan).toFixed(2)}`
            : pan > 0
            ? `R ${pan.toFixed(2)}`
            : "Center"}
        </div>
      </div>
    </div>
  );
}
