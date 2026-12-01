import * as Tone from "tone";
import { piano } from "../../data/sampleMaps";

export class SampledInstrument {
  constructor(config, initialSample) {
    const { attack, release, id } = config || {};
    this.id = id;
    this.type = "sampledInstrument";
    this.synth = new Tone.Sampler({
      urls: {
        ...piano,
        // notes map loads from sampleBank in public
      },
      baseUrl: "/sampleBank/",

      attack: attack || 0.1,

      release: release || 1.0,
    });
  }
  connect(destination) {
    this.synth.connect(destination);
  }
  play(note, length = "8n", time, velocity = 1) {
    this.synth.triggerAttackRelease(note, length, time, velocity);
  }
  dispose() {
    this.synth.dispose();
  }

  setParams(param, value) {
    console.log(
      `Setting ${param} to ${value} for SampledInstrument ${this.id}`
    );
    console.log("Current synth options:", this.synth);

    // Update the synth parameters
    switch (param) {
      case "attack":

      case "release":
        this.setParameter(param, value);
        break;

      default:
        console.warn(`Unknown parameter: ${param}`);
    }
  }
  setParameter(param, value) {
    this.synth.set({
      [param]: value,
    });
  }
}
