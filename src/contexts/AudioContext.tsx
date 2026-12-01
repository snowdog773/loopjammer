import * as Tone from "tone";
import {
  createContext,
  useState,
  useEffect,
  useContext,
  useRef,
  useCallback,
} from "react";

import { AudioEngine } from "@/lib/audio/AudioEngine";
import type { ProjectDocument, TickRange } from "@/lib/daw/projectModel";

const AudioContext = createContext<{
  //   initialized: boolean;
  engine: AudioEngine | null;
  playNote: (note: string, instrumentId: string) => void;
  createInstrument: (type: string, options?: any) => void;
  removeInstrument: (instrumentId: string) => void;
  panVolMaster: (pan: number, volume: number) => void;
  startArpeggio: (instrumentId: string) => void;
  playSong: (song: ProjectDocument) => Promise<void>;
  stopPlayback: () => void;
  skipToStart: () => void;
  skipToEnd: (song: ProjectDocument) => void;
  seekToTick: (tick: number) => void;
  setLoopRange: (range: TickRange | null) => void;
  updateInstrument: (instrumentId: string, value: any, type: any) => void;
  isInitialized: boolean;
  isPlaying: boolean;
  masterMeter: Tone.Meter | null;
  instruments: Map<string, any>;
} | null>(null);

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const engineRef = useRef<AudioEngine | null>(null);
  const initializationPromiseRef = useRef<Promise<void> | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [instruments, setInstruments] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine();
    }
    return () => {
      engineRef.current = null; // Cleanup on unmount
      setIsInitialized(false); // Reset initialised state
      Tone.Transport.stop(); // Stop the transport if it's running
    };
  }, []);

  useEffect(() => {
    const transport = Tone.getTransport();
    const syncPlaybackState = () => {
      setIsPlaying(transport.state === "started");
    };
    transport.on("start", syncPlaybackState);
    transport.on("stop", syncPlaybackState);
    transport.on("pause", syncPlaybackState);
    return () => {
      transport.off("start", syncPlaybackState);
      transport.off("stop", syncPlaybackState);
      transport.off("pause", syncPlaybackState);
    };
  }, []);

  const initializeEngine = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) {
      throw new Error("Audio engine is not available");
    }
    if (!initializationPromiseRef.current) {
      initializationPromiseRef.current = engine.initialize().catch((error) => {
        initializationPromiseRef.current = null;
        throw error;
      });
    }
    await initializationPromiseRef.current;
    setIsInitialized(true);
  }, []);

  const playNote = useCallback(
    async (note: string, instrumentId: string) => {
      if (!isInitialized) {
        await initializeEngine();
      }
      engineRef.current?.playNote(note, instrumentId);
    },
    [initializeEngine, isInitialized]
  );

  const startArpeggio = useCallback(
    async (instrumentId: string) => {
      if (!isInitialized) {
        await initializeEngine();
      }
      engineRef.current?.startArpeggio(instrumentId);
      setIsPlaying(true);
    },
    [initializeEngine, isInitialized]
  );

  const playSong = useCallback(
    async (song: ProjectDocument) => {
      if (!isInitialized) {
        await initializeEngine();
      }
      const engine = engineRef.current;
      if (!engine) {
        throw new Error("Audio engine is not available");
      }
      await engine.playSong(song);
    },
    [initializeEngine, isInitialized]
  );

  const stopPlayback = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.stop();
      setIsPlaying(false);
    }
  }, [engineRef]);

  const skipToStart = useCallback(() => {
    engineRef.current?.skipToStart();
    setIsPlaying(false);
  }, []);

  const skipToEnd = useCallback((song: ProjectDocument) => {
    engineRef.current?.skipToEnd(song);
    setIsPlaying(false);
  }, []);

  const seekToTick = useCallback((tick: number) => {
    engineRef.current?.seekToTick(tick);
  }, []);

  const setLoopRange = useCallback((range: TickRange | null) => {
    engineRef.current?.setLoopRange(range);
  }, []);

  const createInstrument = async (type: string, options?: any) => {
    if (!isInitialized) {
      await initializeEngine();
    }
    await engineRef.current?.createInstrument(type, options);
    if (options?.id) {
      setInstruments((prev) => new Map(prev).set(options.id, options));
    }
  };
  const removeInstrument = useCallback(
    (instrumentId: string) => {
      engineRef.current?.removeInstrument(instrumentId);
    },
    [engineRef]
  );

  const updateInstrument = useCallback(
    async (instrumentId: string, param: any, value: any) => {
      if (!isInitialized) {
        await initializeEngine();
      }
      engineRef.current?.updateInstrument(instrumentId, param, value);
      setInstruments((prev) => {
        const updatedInstruments = new Map(prev);
        const instrument = updatedInstruments.get(instrumentId);
        if (instrument) {
          instrument[param] = value;
          updatedInstruments.set(instrumentId, instrument);
        }
        return updatedInstruments;
      });
    },
    [initializeEngine, isInitialized]
  );

  const panVolMaster = useCallback(
    (pan: number, volume: number) => {
      if (!engineRef.current) return;
      engineRef.current.panVolMaster(pan, volume);
    },
    [engineRef]
  );

  return (
    <AudioContext.Provider
      value={{
        engine: engineRef.current,
        playNote,
        createInstrument,
        removeInstrument,
        updateInstrument,
        panVolMaster,
        startArpeggio,
        playSong,
        stopPlayback,
        skipToStart,
        skipToEnd,
        seekToTick,
        setLoopRange,
        isInitialized,
        isPlaying,
        masterMeter: engineRef.current?.masterMeter || null,
        instruments,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used within AudioProvider");
  }
  return context;
};
