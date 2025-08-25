"use client"

import { useState, useRef, useEffect } from "react"
import { cn } from "@/lib/utils"

interface TrackEvent {
  id: string
  startTime: number
  duration: number
  type: 'audio' | 'midi'
  color?: string
}

export function TrackVisualization() {
  const [playheadPosition, setPlayheadPosition] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  
  // Default values
  const events: TrackEvent[] = []
  const duration = 8
  const pixelsPerSecond = 50
  const totalWidth = duration * pixelsPerSecond

  const handleEventClick = (event: TrackEvent) => {
    console.log('handleEventClick')
  }

  // Generate time markers
  const timeMarkers = []
  for (let i = 0; i <= duration; i++) {
    timeMarkers.push(i)
  }

  return (
    <div className="flex-1 relative bg-background border border-border rounded-r-lg overflow-hidden">
      {/* Time ruler */}
      <div className="h-6 bg-muted border-b border-border relative">
        {timeMarkers.map((time) => (
          <div
            key={time}
            className="absolute top-0 h-full border-l border-border/50 flex items-center px-1"
            style={{ left: `${time * pixelsPerSecond}px` }}
          >
            <span className="text-xs text-muted-foreground">
              {time}s
            </span>
          </div>
        ))}
      </div>

      {/* Track content area */}
      <div 
        ref={containerRef}
        className="relative h-full overflow-x-auto"
        style={{ width: `${totalWidth}px` }}
      >
        {/* Grid lines */}
        <div className="absolute inset-0">
          {timeMarkers.map((time) => (
            <div
              key={time}
              className="absolute top-0 bottom-0 w-px bg-border/30"
              style={{ left: `${time * pixelsPerSecond}px` }}
            />
          ))}
        </div>

        {/* Track events */}
        {events.map((event) => (
          <div
            key={event.id}
            className={cn(
              "absolute top-2 h-12 rounded cursor-pointer transition-colors",
              "hover:brightness-110 border border-border/50",
              event.type === 'audio' ? 'bg-accent' : 'bg-primary'
            )}
            style={{
              left: `${event.startTime * pixelsPerSecond}px`,
              width: `${event.duration * pixelsPerSecond}px`,
              backgroundColor: event.color
            }}
            onClick={() => handleEventClick(event)}
          >
            <div className="p-1 text-xs text-white font-medium truncate">
              {event.type === 'audio' ? '🎵' : '🎹'} {event.duration}s
            </div>
          </div>
        ))}

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10 pointer-events-none"
          style={{ left: `${playheadPosition * pixelsPerSecond}px` }}
        />
      </div>
    </div>
  )
}

export type { TrackEvent }
