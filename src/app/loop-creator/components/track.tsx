"use client";

import { TrackController } from "./track-controller";
import { TrackVisualization, TrackEvent } from "./track-visualization";
import { Button } from "@/components/ui/button";
import { IconX } from "@tabler/icons-react";
import { useDispatch } from "react-redux";
import { removeTrack } from "@/store/slices/loopSlice";
interface TrackProps {
  data: any;
}
export function Track({ data }: TrackProps) {
  const dispatch = useDispatch();

  const handleRemove = () => {
    console.log("handleRemove");
    dispatch(removeTrack(data.id));
  };
  return (
    <div className="relative h-16 bg-card border border-border rounded-lg overflow-hidden group">
      {/* Remove button - shown on hover */}
      <Button
        size="sm"
        variant="destructive"
        className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={handleRemove}
      >
        <IconX className="h-3 w-3" />
      </Button>

      <div className="flex h-full">
        <TrackController data={data} />
        <TrackVisualization />
      </div>
    </div>
  );
}

export type { TrackEvent };
