"use client";
import React, { useEffect, useState, useRef } from "react";
import { useAudio } from "@/contexts/AudioContext";

export default function StereoVuMeter() {
  const { isInitialized, masterMeter } = useAudio();
  const [leftLevel, setLeftLevel] = useState(0);
  const [rightLevel, setRightLevel] = useState(0);

  // smoothing factor: closer to 1 = slower falloff
  const smoothing = 0.7;
  const leftRef = useRef(0);
  const rightRef = useRef(0);

  useEffect(() => {
    const updateLevels = () => {
      const levels = masterMeter?.getValue();

      if (!levels || !Array.isArray(levels) || levels.length !== 2) {
        return;
      }
      const targetL = levels[0];
      const targetR = levels[1];

      // instant attack, smoothed decay
      leftRef.current =
        targetL > leftRef.current
          ? targetL
          : leftRef.current * smoothing + targetL * (1 - smoothing);
      rightRef.current =
        targetR > rightRef.current
          ? targetR
          : rightRef.current * smoothing + targetR * (1 - smoothing);

      setLeftLevel(leftRef.current);
      setRightLevel(rightRef.current);
    };

    if (isInitialized && masterMeter) {
      const interval = setInterval(updateLevels, 200); // 5fps
      return () => clearInterval(interval);
    }
    setLeftLevel(0);
    setRightLevel(0);
  }, [isInitialized, masterMeter]);

  return (
    <div className="flex items-center gap-1.5" aria-label="Master output levels">
      <VUBar level={leftLevel} label="L" />
      <VUBar level={rightLevel} label="R" />
    </div>
  );
}

function VUBar({ level, label }: { level: number; label: string }) {
  const width = Math.min(1, level) * 100;
  return (
    <div className="flex items-center gap-1">
      <span className="text-[8px] text-muted-foreground">{label}</span>
      <div className="h-1 w-12 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-100"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
