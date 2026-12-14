/**
 * Warm Rhodes-inspired Web Audio API synthesizer.
 * Zero external audio files — works offline and loads instantaneously.
 */

class ElectricPianoSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeTimeouts: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.42;

      // Soft master lowpass for warmth
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.7;

      this.masterGain.connect(filter);
      filter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public stopScheduled(): void {
    for (const id of this.activeTimeouts) {
      window.clearTimeout(id);
    }
    this.activeTimeouts = [];
  }

  public playNote(midi: number, durationSec = 1.1, velocity = 0.5, startOffsetSec = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + startOffsetSec;
    const freq = this.midiToFreq(midi);

    // Note envelope gain
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.012);
    env.gain.exponentialRampToValueAtTime(velocity * 0.45, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    // Fundamental (sine) — warm body
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Soft 2nd harmonic (triangle) — Rhodes tine character
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);
    osc2Gain.gain.exponentialRampToValueAtTime(0.02, now + 0.35);

    // Subtle bell attack (4th harmonic)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 4, now);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.06, now);
    osc3Gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);
    osc3.connect(osc3Gain);
    osc3Gain.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    const stopAt = now + durationSec + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  public playChord(midiNotes: number[], durationSec = 1.4, strumMs = 24): void {
    const velocity = Math.min(0.42, 1.35 / Math.max(1, midiNotes.length));
    midiNotes.forEach((midi, i) => {
      this.playNote(midi, durationSec, velocity, (i * strumMs) / 1000);
    });
  }

  public playSequence(
    voicings: number[][],
    stepMs = 820,
    onChordStart?: (index: number | null) => void
  ): void {
    this.stopScheduled();
    voicings.forEach((voicing, idx) => {
      const delay = idx * stepMs;
      const isLast = idx === voicings.length - 1;
      const durationSec = isLast ? 1.8 : (stepMs / 1000) * 1.15;
      const timerId = window.setTimeout(() => {
        onChordStart?.(idx);
        this.playChord(voicing, durationSec, 22);
      }, delay);
      this.activeTimeouts.push(timerId);
    });

    const endId = window.setTimeout(() => {
      onChordStart?.(null);
    }, stepMs * voicings.length + 500);
    this.activeTimeouts.push(endId);
  }

  public playProgression(
    voicings: [number[], number[], number[]],
    stepMs = 820,
    onChordStart?: (index: number | null) => void
  ): void {
    this.playSequence(voicings, stepMs, onChordStart);
  }

  /**
   * Play a 2-bar Real Book lead sheet excerpt: soft Rhodes comping on beat 1 of each bar
   * plus the rhythmic melody line on top.
   */
  public playLeadSheet(
    chord1Midi: number[],
    chord2Midi: number[],
    melody1: { midi: number | null; beats: number }[],
    melody2: { midi: number | null; beats: number }[],
    bpm = 132,
    onBarStart?: (barIdx: 0 | 1 | null) => void
  ): void {
    this.stopScheduled();
    const beatMs = (60 / bpm) * 1000;
    const barMs = beatMs * 4;

    const bars = [
      { chord: chord1Midi, melody: melody1 },
      { chord: chord2Midi, melody: melody2 },
    ];

    bars.forEach((bar, barIdx) => {
      const barStartMs = barIdx * barMs;

      // Highlight bar + comp chord softly (shift down an octave if needed to sit under melody)
      const compId = window.setTimeout(() => {
        onBarStart?.(barIdx as 0 | 1);
        const compNotes = bar.chord.map((n, i) => (i === 0 ? n : n > 67 ? n - 12 : n));
        this.playChord(compNotes, (barMs / 1000) * 0.95, 18);
      }, barStartMs);
      this.activeTimeouts.push(compId);

      // Schedule melody notes
      let beatCursor = 0;
      for (const ev of bar.melody) {
        const noteDelayMs = barStartMs + beatCursor * beatMs;
        const durSec = Math.max(0.18, (ev.beats * beatMs) / 1000 * 0.92);
        if (ev.midi !== null) {
          const midi = ev.midi;
          const noteId = window.setTimeout(() => {
            this.playNote(midi, durSec, 0.56);
          }, noteDelayMs);
          this.activeTimeouts.push(noteId);
        }
        beatCursor += ev.beats;
      }
    });

    const endId = window.setTimeout(() => {
      onBarStart?.(null);
    }, barMs * 2 + 250);
    this.activeTimeouts.push(endId);
  }

  public playFeedback(isCorrect: boolean): void {
    if (isCorrect) {
      this.playNote(72, 0.22, 0.25, 0);
      this.playNote(76, 0.35, 0.25, 0.07);
    } else {
      this.playNote(46, 0.3, 0.25, 0);
      this.playNote(45, 0.35, 0.22, 0.09);
    }
  }
}

export const synth = new ElectricPianoSynth();
