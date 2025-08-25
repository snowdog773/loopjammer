"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { InputTrackName } from "@/components/ui/input-track-name";
import { cn } from "@/lib/utils";
import { changeTrackName } from "@/store/slices/loopSlice";
import { useDispatch } from "react-redux";
interface TrackControllerProps {
  data: any;
}
export function TrackController({ data }: TrackControllerProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isSolo, setIsSolo] = useState(false);
  const [volume, setVolume] = useState([75]);
  const [pan, setPan] = useState([0]);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(data?.name || "Track Name");

  const dispatch = useDispatch();
  const handleMute = () => {
    console.log("handleMute");
    const newMuted = !isMuted;
    setIsMuted(newMuted);
  };

  const handleSolo = () => {
    console.log("handleSolo");
    const newSolo = !isSolo;
    setIsSolo(newSolo);
  };

  const handleVolumeChange = (value: number[]) => {
    console.log("handleVolumeChange");
    setVolume(value);
  };

  const handlePanChange = (value: number[]) => {
    console.log("handlePanChange");
    setPan(value);
  };

  const handleNameClick = () => {
    setIsEditing(true);
  };

  const handleNameSubmit = () => {
    dispatch(changeTrackName({ id: data?.id, name: editValue }));

    setIsEditing(false);
    // trackRenameHandler(editValue); // This will be implemented later
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleNameSubmit();
    }
    if (e.key === "Escape") {
      setEditValue(data?.name || "Track Name");
      setIsEditing(false);
    }
  };

  return (
    <div className="w-48 bg-card border-r border-border gap-2 p-2 flex flex-col">
      {isEditing ? (
        <InputTrackName
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleNameKeyDown}
          onBlur={handleNameSubmit}
          className="text-sm font-medium text-center h-6 px-2"
          autoFocus
        />
      ) : (
        <div
          className="text-sm font-medium text-center cursor-pointer hover:bg-muted rounded px-2 py-1 transition-colors"
          onClick={handleNameClick}
        >
          {data?.name || "Track Name"}
        </div>
      )}

      {/* Mute/Solo Buttons */}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant={isMuted ? "destructive" : "outline"}
          onClick={handleMute}
          className="flex-1"
        >
          M
        </Button>
        <Button
          size="sm"
          variant={isSolo ? "default" : "outline"}
          onClick={handleSolo}
          className="flex-1"
        >
          S
        </Button>
      </div>

      {/* Volume Control */}
      <div className="space-y-2">
        <label className="text-xs text-muted-foreground">Volume</label>
        <Slider
          value={volume}
          onValueChange={handleVolumeChange}
          max={100}
          min={0}
          step={1}
          className="w-full"
        />
        <div className="text-xs text-center text-muted-foreground">
          {volume[0]}%
        </div>
      </div>

      {/* Pan Control */}
      <div className="space-y-2">
        <label className="text-xs text-muted-foreground">Pan</label>
        <Slider
          value={pan}
          onValueChange={handlePanChange}
          max={100}
          min={-100}
          step={1}
          className="w-full"
        />
        <div className="text-xs text-center text-muted-foreground">
          {pan[0] === 0
            ? "C"
            : pan[0] > 0
            ? `R${pan[0]}`
            : `L${Math.abs(pan[0])}`}
        </div>
      </div>
    </div>
  );
}
