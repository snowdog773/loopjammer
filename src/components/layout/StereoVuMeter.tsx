"use client";
import React, { useEffect, useState, useRef } from "react";
import { useSelector } from "react-redux";
import { useAudio } from "@/contexts/AudioContext";

export default function StereoVuMeter() {
  const { engine, isInitialized, masterMeter } = useAudio();
  // const { masterMeter } = engine || {};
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
        console.error("Invalid master levels data");
        return { left: 0, right: 0 };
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

    if (isInitialized) {
      const interval = setInterval(updateLevels, 200); // 5fps
      return () => clearInterval(interval);
    }
  }, [isInitialized]);

  return (
    <div style={{ display: "flex", gap: 12 }}>
      <VUBar level={leftLevel} label="L" />
      <VUBar level={rightLevel} label="R" />
    </div>
  );
}

function VUBar({ level, label }: { level: number; label: string }) {
  const height = Math.min(1, level) * 100;
  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <div
        style={{
          height: 100,
          width: 20,
          background: "#eee",
          position: "relative",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            bottom: 0,
            width: "100%",
            height: `${height}%`,
            background: "limegreen",
            transition: "height 0.1s linear",
          }}
        />
      </div>
      <span style={{ fontSize: 12, marginTop: 4 }}>{label}</span>
    </div>
  );
}
