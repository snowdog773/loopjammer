import * as Tone from "tone";

export class FMSynth {
  constructor(config) {
    const { attack, decay, sustain, release, id } = config || {};
    this.id = id;
    this.type = "FMSynth";
    this.synth = new Tone.FMSynth({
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
  }
  connect(destination) {
    this.synth.connect(destination);
  }
  play(note, length = "8n") {
    this.synth.triggerAttackRelease(note, length);
  }
  dispose() {
    this.synth.dispose();
  }
}
