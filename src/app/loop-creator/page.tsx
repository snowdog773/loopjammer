"use client";
import { useSelector, useDispatch } from "react-redux";
import { Track } from "./components/track";
import { Transport } from "./components/transport";
import { nanoid } from "nanoid";
import { NewTrackModal } from "./components/new-track-modal";
import { ScrollArea } from "@/components/ui/scroll-area";
import { addTrack } from "@/store/slices/loopSlice";
export default function LoopBuilder() {
  const tracks = useSelector((state: any) => state.loop.tracks);
  const dispatch = useDispatch();
  const handleAddTrack = (id: string) => {
    dispatch(
      addTrack({
        id: nanoid(),
        name: `Track ${tracks.length + 1}`,
        events: [],
        instrument: id,
      })
    );
  };

  return (
    <div className="h-screen flex flex-col">
      {/* basis in div below controls heihgt of tracks display */}
      <div className="basis-[70%] bg-background border-b border-border p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Tracks</h2>
          <NewTrackModal handleAddTrack={handleAddTrack} />
        </div>

        <ScrollArea className="h-full">
          {tracks.map((track: any) => (
            <Track key={track.id} data={track} />
          ))}
        </ScrollArea>
      </div>

      {/* Transport Panel */}
      <Transport />
    </div>
  );
}
