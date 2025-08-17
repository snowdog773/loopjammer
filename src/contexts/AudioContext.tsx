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

const AudioContext = createContext<{
  //   initialized: boolean;
  engine: AudioEngine | null;
  playNote: (note: string, instrumentId: string) => void;
  createInstrument: (type: string, options?: any) => void;
  removeInstrument: (instrumentId: string) => void;
  panVolMaster: (pan: number, volume: number) => void;
  startArpeggio: (instrumentId: string) => void;
  stopPlayback: () => void;
  updateInstrument: (instrumentId: string, value: any, type: any) => void;
  isInitialized: boolean;
  isPlaying: boolean;
  masterMeter: Tone.Meter | null;
  instruments: Map<string, any>;
} | null>(null);

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const engineRef = useRef<AudioEngine | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [instruments, setInstruments] = useState<Map<string, any>>(new Map());
  console.log(instruments);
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

  const playNote = useCallback(
    async (note: string, instrumentId: string) => {
      console.log("playNote called in context", note, instrumentId);
      if (!isInitialized) {
        await engineRef.current?.initialize();
        setIsInitialized(true);
      }
      engineRef.current?.playNote(note, instrumentId);
    },
    [isInitialized, engineRef]
  );

  const startArpeggio = useCallback(
    async (instrumentId: string) => {
      if (!isInitialized) {
        await engineRef.current?.initialize();
        setIsInitialized(true);
        setIsPlaying(true);
      }
      engineRef.current?.startArpeggio(instrumentId);
    },
    [isInitialized, engineRef]
  );

  const stopPlayback = useCallback(() => {
    console.log("stopPlayback called in context");
    if (engineRef.current) {
      engineRef.current.stop();
      setIsPlaying(false);
    }
  }, [engineRef]);

  const createInstrument = async (type: string, options?: any) => {
    console.log("context createInstrument called", type, options);
    if (!isInitialized) {
      await engineRef.current?.initialize();
      setIsInitialized(true);

      engineRef.current?.createInstrument(type, options);
      setInstruments((prev) => new Map(prev).set(options.id, options));
    }
  };
  const removeInstrument = useCallback(
    (instrumentId: string) => {
      console.log("removeInstrument called in context", instrumentId);

      engineRef.current?.removeInstrument(instrumentId);
    },
    [engineRef]
  );

  const updateInstrument = useCallback(
    async (instrumentId: string, param: any, value: any) => {
      console.log("updateInstrument called in context", instrumentId);
      if (!isInitialized) {
        await engineRef.current?.initialize();
        setIsInitialized(true);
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
    [engineRef]
  );

  const panVolMaster = useCallback(
    (pan: number, volume: number) => {
      if (!engineRef.current) return;
      console.log("panVolMaster called in context", pan, volume);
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
        stopPlayback,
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
