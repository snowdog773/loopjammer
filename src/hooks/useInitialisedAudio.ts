// import { useAudio } from "@/contexts/AudioContext";
// import { useCallback } from "react";
// import { AudioEngine } from "@/lib/audio/AudioEngine";

// export function useInitialisedAudio() {
//   const { audioEngine, ensureAudioInitialized, isInitialized, isInitializing } =
//     useAudio();

//   const withAudio = useCallback(
//     async <T>(
//       callback: (engine: AudioEngine) => T | Promise<T>
//     ): Promise<T> => {
//       const engine = await ensureAudioInitialized();
//       return callback(engine);
//     },
//     [ensureAudioInitialized]
//   );

//   return {
//     audioEngine,
//     isInitialized,
//     isInitializing,
//     withAudio,
//   };
// }
