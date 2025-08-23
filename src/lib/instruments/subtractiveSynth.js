import * as Tone from "tone";

export class SubtractiveSynth {
  constructor(config) {
    const { attack, decay, sustain, release, id } = config || {};
    this.id = id;
    this.type = "subtractiveSynth";

    // Create a PolySynth with Tone.Synth voices
    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "sine",
      },
      envelope: {
        attack: attack || 0.1,
        decay: decay || 0.1,
        sustain: sustain || 0.5,
        release: release || 1.0,
      },
    });
    this.filter = new Tone.Filter({
      type: "lowpass",
      frequency: 1000,

      rolloff: -24,
      Q: 1,
    });
  }

  connect(destination) {
    this.synth.connect(this.filter);
    this.filter.connect(destination);
  }

  // Play multiple notes, or a single note string
  play(note, length = "8n") {
    if (Array.isArray(note)) {
      this.synth.triggerAttackRelease(note, length);
    } else {
      this.synth.triggerAttackRelease(note, length);
    }
  }

  dispose() {
    this.synth.dispose();
  }

  setParams(param, value) {
    console.log(`Setting ${param} to ${value} for SubtractiveSynth ${this.id}`);
    console.log("Current synth options:", this.synth);

    // Update the synth parameters
    switch (param) {
      case "oscillatorType":
        this.setOscillatorType(value);
        break;
      case "attack":
      case "decay":
      case "sustain":
      case "release":
        this.setEnvelope(param, value);
        break;
      case "detune":
        this.synth.set({ oscillator: { detune: value } });
        break;
      case "filterFrequency":
      case "filterType":
      case "filterResonance":
      case "filterRolloff":
        this.setFilter(param, value);
        break;
      default:
        console.warn(`Unknown parameter: ${param}`);
    }
  }

  setOscillatorType(type) {
    // PolySynth has a "set" method to update all voices
    this.synth.set({
      oscillator: {
        type,
      },
    });
  }

  setEnvelope(param, value) {
    // envelope is part of the synth options on each voice
    // we update all voices via set
    this.synth.set({
      envelope: {
        [param]: value,
      },
    });
  }

  setFilter(param, value) {
    console.log(
      `Setting filter ${param} to ${value} for SubtractiveSynth ${this.id}`
    );
    // Update the filter parameters
    switch (param) {
      case "filterFrequency":
        this.filter.frequency.rampTo(value, 0.3);
        break;
      case "filterType":
        this.filter.type = value;
        break;
      case "filterResonance":
        this.filter.Q.rampTo(value, 0.3);
        break;
      case "filterRolloff":
        this.filter.rolloff = value;
        break;
      default:
        console.warn(`Unknown filter parameter: ${param}`);
    }
  }
}
