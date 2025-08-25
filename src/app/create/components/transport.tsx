"use client";

import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Input } from "@/components/ui/input";
import { changeBpm, changeTimeSignature } from "@/store/slices/loopSlice";

export function Transport() {
  const bpm = useSelector((state: any) => state.loop.bpm);
  const timeSignature = useSelector((state: any) => state.loop.timeSignature);
  const dispatch = useDispatch();
  
  const [isEditingBpm, setIsEditingBpm] = useState(false);
  const [bpmEditValue, setBpmEditValue] = useState("120");
  const [isEditingTimeSignature, setIsEditingTimeSignature] = useState(false);
  const [timeSignatureEditValue, setTimeSignatureEditValue] = useState(`${timeSignature[0]}/${timeSignature[1]}`);

  const handleBpmClick = () => {
    setIsEditingBpm(true);
    setBpmEditValue(bpm.toString());
  };

  const handleBpmSubmit = () => {
    const newBpm = parseInt(bpmEditValue);
    if (!isNaN(newBpm) && newBpm >= 60 && newBpm <= 200) {
      dispatch(changeBpm(newBpm));
    } else {
      setBpmEditValue(bpm.toString());
    }
    setIsEditingBpm(false);
  };

  const handleBpmKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBpmSubmit();
    }
    if (e.key === "Escape") {
      setBpmEditValue(bpm);
      setIsEditingBpm(false);
    }
  };

  const handleTimeSignatureClick = () => {
    setIsEditingTimeSignature(true);
    setTimeSignatureEditValue(`${timeSignature[0]}/${timeSignature[1]}`);
  };

  const handleTimeSignatureSubmit = () => {
    const parts = timeSignatureEditValue.split('/');
    if (parts.length === 2) {
      const numerator = parseInt(parts[0]);
      const denominator = parseInt(parts[1]);
      if (!isNaN(numerator) && !isNaN(denominator) && numerator > 0 && denominator > 0) {
        dispatch(changeTimeSignature([numerator, denominator]));
      } else {
        setTimeSignatureEditValue(`${timeSignature[0]}/${timeSignature[1]}`);
      }
    } else {
      setTimeSignatureEditValue(`${timeSignature[0]}/${timeSignature[1]}`);
    }
    setIsEditingTimeSignature(false);
  };

  const handleTimeSignatureKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleTimeSignatureSubmit();
    }
    if (e.key === "Escape") {
      setTimeSignatureEditValue(`${timeSignature[0]}/${timeSignature[1]}`);
      setIsEditingTimeSignature(false);
    }
  };

  return (
    <div className="basis-[30%] bg-card border-t border-border p-4">
      <div className="h-full flex items-center justify-between">
        {/* Transport Controls */}
        <div className="flex items-center gap-4">
          <button className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors">
            ⏪
          </button>
          <button className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors">
            ⏯️
          </button>
          <button className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors">
            ⏹️
          </button>
          <button className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors">
            ⏩
          </button>
        </div>

        {/* BPM and Time Signature Controls */}
        <div className="flex items-center gap-6">
          {/* BPM Control */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">BPM:</label>
            <div className="flex items-center gap-2">
              {isEditingBpm ? (
                <Input
                  type="number"
                  value={bpmEditValue}
                  onChange={(e) => setBpmEditValue(e.target.value)}
                  onKeyDown={handleBpmKeyDown}
                  onBlur={handleBpmSubmit}
                  min="60"
                  max="200"
                  className="w-16 px-2 py-1 text-sm"
                  autoFocus
                />
              ) : (
                <div
                  className="w-16 px-2 py-1 text-sm border border-border rounded bg-background cursor-pointer hover:bg-muted transition-colors text-center"
                  onClick={handleBpmClick}
                >
                  {bpm}
                </div>
              )}
            </div>
          </div>

          {/* Time Signature Control */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Time:</label>
            <div className="flex items-center gap-2">
              {isEditingTimeSignature ? (
                <Input
                  type="text"
                  value={timeSignatureEditValue}
                  onChange={(e) => setTimeSignatureEditValue(e.target.value)}
                  onKeyDown={handleTimeSignatureKeyDown}
                  onBlur={handleTimeSignatureSubmit}
                  placeholder="4/4"
                  className="w-12 px-2 py-1 text-sm"
                  autoFocus
                />
              ) : (
                <div
                  className="w-12 px-2 py-1 text-sm border border-border rounded bg-background cursor-pointer hover:bg-muted transition-colors text-center"
                  onClick={handleTimeSignatureClick}
                >
                  {timeSignature[0]}/{timeSignature[1]}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
