import * as Tone from "tone";
import { SubtractiveSynth } from "../instruments/subtractiveSynth";
import { FMSynth } from "../instruments/FMSynth";
import { SampledInstrument } from "../instruments/sampledInstrument";
import {
  TICKS_PER_QUARTER_NOTE,
  type ProjectDocument,
  type TickRange,
  type Track,
} from "../daw/projectModel";

export class AudioEngine {
  private masterBus: Tone.Channel;
  private initializationPromise: Promise<void> | null = null;
  private trackInstrumentConfigurations = new Map<string, string>();
  private songEndTicks = 0;
  private songEndEventId: number | null = null;
  private songPlaybackActive = false;
  private loopRange: TickRange | null = null;
  instruments: Map<string, any> = new Map();
  tracks: Map<string, Tone.Channel> = new Map();

  masterMeter: Tone.Meter | null = null;

  constructor() {
    this.masterBus = new Tone.Channel();
  }

  async initialize(): Promise<void> {
    if (this.initializationPromise) {
      await this.initializationPromise;
      await Tone.start();
      return;
    }

    this.initializationPromise = this.initializeAudioGraph();
    try {
      await this.initializationPromise;
    } catch (error) {
      this.initializationPromise = null;
      throw error;
    }
  }

  private async initializeAudioGraph(): Promise<void> {
    await Tone.start();
    Tone.getTransport().PPQ = TICKS_PER_QUARTER_NOTE;

    const compressor = new Tone.Compressor(-30, 3);
    const limiter = new Tone.Limiter(-3);
    this.masterMeter = new Tone.Meter({ normalRange: true, channelCount: 2 });
    this.masterBus.chain(compressor, limiter, this.masterMeter);
    this.masterMeter.toDestination();
  }

  playNote(
    note: string,
    instrumentId: string,
    duration = "4n",
    time?: number,
    velocity = 1
  ) {
    const instrument = this.instruments.get(instrumentId);
    if (!instrument) {
      console.error(`Instrument with ID ${instrumentId} not found`);
      return;
    }
    instrument.play(note, duration, time, velocity);
  }

  async playSong(song: ProjectDocument): Promise<void> {
    const transport = Tone.getTransport();
    const requestedStartTick = transport.ticks;
    transport.stop();
    transport.cancel(0);
    this.clearSongEndEvent();
    this.songPlaybackActive = false;
    transport.loop = false;
    transport.bpm.value = song.tempoBpm;
    transport.timeSignature = [
      song.timeSignature.numerator,
      song.timeSignature.denominator,
    ];

    const soloTrack = song.tracks.find((track) => track.solo && !track.muted);
    const audibleTracks = song.tracks.filter(
      (track) =>
        !track.muted && (!soloTrack || track.id === soloTrack.id)
    );
    await this.prepareSongTracks(song.tracks, audibleTracks);

    const notes = audibleTracks.flatMap((track) =>
      track.events.map((event) => ({ track, event }))
    );
    this.songEndTicks = song.tracks.reduce(
      (songEnd, track) =>
        track.events.reduce(
          (trackEnd, event) =>
            Math.max(trackEnd, event.startTick + event.durationTicks),
          songEnd
        ),
      0
    );
    transport.ticks =
      requestedStartTick >= this.songEndTicks ? 0 : requestedStartTick;
    if (notes.length === 0) {
      return;
    }

    for (const { track, event } of notes) {
      const instrumentId = this.getTrackInstrumentId(track.id);
      const note = Tone.Frequency(event.note, "midi").toNote();
      const duration = `${event.durationTicks}i`;
      transport.scheduleOnce(
        (time) =>
          this.playNote(
            note,
            instrumentId,
            duration,
            time,
            event.velocity / 127
          ),
        `${event.startTick}i`
      );
    }

    this.songPlaybackActive = true;
    this.applyLoopRange();
    this.scheduleSongEnd();
    transport.start();
  }

  seekToTick(tick: number): void {
    Tone.getTransport().ticks = Math.max(0, Math.round(tick));
  }

  setLoopRange(range: TickRange | null): void {
    if (
      range &&
      Number.isFinite(range.startTick) &&
      Number.isFinite(range.endTick) &&
      range.startTick >= 0 &&
      range.endTick > range.startTick
    ) {
      this.loopRange = {
        startTick: Math.round(range.startTick),
        endTick: Math.round(range.endTick),
      };
    } else {
      this.loopRange = null;
    }
    this.applyLoopRange();
    this.scheduleSongEnd();
  }

  private applyLoopRange(): void {
    const transport = Tone.getTransport();
    if (this.loopRange) {
      transport.setLoopPoints(
        `${this.loopRange.startTick}i`,
        `${this.loopRange.endTick}i`
      );
      transport.loop = true;
    } else {
      transport.loop = false;
    }
  }

  private clearSongEndEvent(): void {
    if (this.songEndEventId !== null) {
      Tone.getTransport().clear(this.songEndEventId);
      this.songEndEventId = null;
    }
  }

  private scheduleSongEnd(): void {
    const transport = Tone.getTransport();
    this.clearSongEndEvent();
    if (
      !this.songPlaybackActive ||
      this.loopRange ||
      this.songEndTicks <= 0 ||
      transport.ticks >= this.songEndTicks
    ) {
      if (
        this.songPlaybackActive &&
        !this.loopRange &&
        this.songEndTicks > 0 &&
        transport.ticks >= this.songEndTicks
      ) {
        this.songPlaybackActive = false;
        transport.pause();
      }
      return;
    }

    this.songEndEventId = transport.scheduleOnce((time) => {
      this.songPlaybackActive = false;
      this.songEndEventId = null;
      transport.pause(time);
    }, `${this.songEndTicks}i`);
  }

  private getTrackInstrumentId(trackId: string): string {
    return `daw-track:${trackId}`;
  }

  private async prepareSongTracks(
    tracks: Track[],
    audibleTracks: Track[]
  ): Promise<void> {
    const trackIds = new Set(tracks.map((track) => track.id));
    for (const [trackId, channel] of this.tracks) {
      if (!trackIds.has(trackId)) {
        const instrumentId = this.getTrackInstrumentId(trackId);
        if (this.instruments.has(instrumentId)) {
          this.removeInstrument(instrumentId);
        }
        channel.dispose();
        this.tracks.delete(trackId);
      }
    }

    const audibleTrackIds = new Set(audibleTracks.map((track) => track.id));
    for (const track of tracks) {
      let channel = this.tracks.get(track.id);
      if (!channel) {
        channel = new Tone.Channel(track.volumeDb, track.pan);
        channel.connect(this.masterBus);
        this.tracks.set(track.id, channel);
      } else {
        channel.volume.rampTo(track.volumeDb, 0.03);
        channel.pan.rampTo(track.pan, 0.03);
      }

      if (!audibleTrackIds.has(track.id)) {
        continue;
      }

      const instrumentId = this.getTrackInstrumentId(track.id);
      const configuration = JSON.stringify({
        type: track.instrument.type,
        parameters: track.instrument.parameters,
      });
      if (
        this.trackInstrumentConfigurations.get(track.id) === configuration &&
        this.instruments.has(instrumentId)
      ) {
        continue;
      }

      if (this.instruments.has(instrumentId)) {
        this.removeInstrument(instrumentId);
      }
      await this.createInstrumentForDestination(
        track.instrument.type,
        { ...track.instrument.parameters, id: instrumentId },
        channel
      );
      this.trackInstrumentConfigurations.set(track.id, configuration);
    }
  }

  // This is for auditioning instruments.
  startArpeggio(instrumentId: string) {
    const notes = ["C4", "E4", "G4", "B4", "G4", "E4"]; // Change this to whatever you want
    let index = 0;

    // Clear any previous loop
    Tone.getTransport().loop = false;
    Tone.getTransport().cancel();

    // Schedule a repeating event every quarter note
    Tone.getTransport().scheduleRepeat((time) => {
      this.playNote(notes[index], instrumentId, "4n", time);
      index = (index + 1) % notes.length;
    }, "4n");

    Tone.getTransport().start();
  }

  async createInstrument(type: string, options?: any) {
    console.log("createInstrument called in Engine", type, options);
    await this.createInstrumentForDestination(type, options, this.masterBus);
  }

  private async createInstrumentForDestination(
    type: string,
    options: any,
    destination: Tone.ToneAudioNode
  ) {
    let instrument;
    switch (type) {
      case "subtractive-synth":
        instrument = new SubtractiveSynth(options);
        break;
      case "fm-synth":
        instrument = new FMSynth(options);

        break;
      case "piano":
        instrument = await new SampledInstrument(options, "piano");
        console.log(`Instrument created:`, instrument);
        break;
      // Add more instrument types as needed
      default:
        throw new Error(`Unknown instrument type: ${type}`);
    }

    await instrument.connect(destination);
    this.instruments.set(options.id, instrument);
  }

  removeInstrument(instrumentId: string) {
    console.log("removeInstrument called in Engine", instrumentId);
    const instrument = this.instruments.get(instrumentId);
    if (instrument) {
      instrument.dispose();
      this.instruments.delete(instrumentId);
      const trackId = instrumentId.startsWith("daw-track:")
        ? instrumentId.slice("daw-track:".length)
        : null;
      if (trackId) {
        this.trackInstrumentConfigurations.delete(trackId);
      }
      console.log(`Instrument with ID ${instrumentId} removed`);
    } else {
      console.error(`Instrument with ID ${instrumentId} not found`);
    }
  }

  getMasterLevel() {
    if (!this.masterMeter) {
      console.error("Master meter not initialized");
      return { left: 0, right: 0 };
    }
    const levels = this.masterMeter.getValue();

    if (!levels || !Array.isArray(levels) || levels.length !== 2) {
      console.error("Invalid master levels data");
      return { left: 0, right: 0 };
    }
    return {
      left: levels[0],
      right: levels[1],
    };
  }

  panVolMaster(pan: number, volume: number) {
    if (!this.masterBus) {
      console.error("Master bus not initialized");
      return;
    }
    this.masterBus.pan.rampTo(pan, 0.05);
    this.masterBus.volume.rampTo(volume, 0.05);
  }

  updateInstrument(instrumentId: string, param: any, value: any) {
    const instrument = this.instruments.get(instrumentId);
    if (!instrument) {
      console.error(`Instrument with ID ${instrumentId} not found`);
      return;
    }
    instrument.setParams(param, value);
  }

  // Transport controls
  play() {
    Tone.getTransport().start();
  }

  stop() {
    const transport = Tone.getTransport();
    this.songPlaybackActive = false;
    this.clearSongEndEvent();
    transport.pause();
    transport.cancel(0);
  }

  skipToStart() {
    this.stop();
    Tone.getTransport().ticks = 0;
  }

  skipToEnd(song: ProjectDocument) {
    this.stop();
    const songEndTicks = song.tracks.reduce(
      (songEnd, track) =>
        track.events.reduce(
          (trackEnd, event) =>
            Math.max(trackEnd, event.startTick + event.durationTicks),
          songEnd
        ),
      0
    );
    this.songEndTicks = songEndTicks;
    Tone.getTransport().ticks = songEndTicks;
  }

  pause() {
    Tone.getTransport().pause();
  }

  get transport() {
    return Tone.getTransport();
  }
}
