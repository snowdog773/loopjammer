import * as Tone from "tone";
import { SubtractiveSynth } from "../instruments/subtractiveSynth";
import { FMSynth } from "../instruments/FMSynth";
import { SampledInstrument } from "../instruments/sampledInstrument";
import { th } from "zod/v4/locales";
import { float32ToRms } from "@/utils/float32ToRms";
export class AudioEngine {
  private masterBus: Tone.Channel;
  instruments: Map<string, any> = new Map();
  tracks: Map<string, Tone.Channel> = new Map();

  masterMeter: Tone.Meter | null = null;

  constructor() {
    this.masterBus = new Tone.Channel();
  }

  async initialize() {
    await Tone.start();
    console.log("Audio context initialized");

    const limiter = new Tone.Limiter(-3);
    const compressor = new Tone.Compressor(-30, 3);

    this.masterBus.disconnect();

    this.masterMeter = new Tone.Meter({ normalRange: true, channelCount: 2 });
    this.masterBus.chain(compressor, limiter, this.masterMeter);
    this.masterBus.toDestination();
    // this.masterBus.chain(compressor, limiter);
    // this.masterBus.connect(this.masterMeter); // tap the signal
    // this.masterBus.toDestination();
  }

  playNote(note: string, instrumentId: string) {
    const instrument = this.instruments.get(instrumentId);
    if (!instrument) {
      console.error(`Instrument with ID ${instrumentId} not found`);
      return;
    }
    instrument.play(note, "4n");
    console.log(instrumentId, note);
  }

  //this is for auditoning instruments
  startArpeggio(instrumentId: string) {
    const notes = ["C4", "E4", "G4", "B4", "G4", "E4"]; // Change this to whatever you want
    let index = 0;

    // Clear any previous loop
    Tone.getTransport().cancel();

    // Schedule a repeating event every quarter note
    Tone.getTransport().scheduleRepeat((time) => {
      this.playNote(notes[index], instrumentId);
      index = (index + 1) % notes.length;
    }, "4n");

    Tone.getTransport().start();
  }

  async createInstrument(type: string, options?: any) {
    console.log("createInstrument called in Engine", type, options);
    // Instrument factory logic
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

    await instrument.connect(this.masterBus);
    this.instruments.set(options.id, instrument);
    console.log(`All instruments:`, this.instruments);
  }

  removeInstrument(instrumentId: string) {
    console.log("removeInstrument called in Engine", instrumentId);
    const instrument = this.instruments.get(instrumentId);
    if (instrument) {
      instrument.dispose();
      this.instruments.delete(instrumentId);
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
    this.masterBus.set({
      pan: pan,
      volume: volume,
    });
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
    Tone.getTransport().stop();
  }

  pause() {
    Tone.getTransport().pause();
  }

  get transport() {
    return Tone.getTransport();
  }
}
