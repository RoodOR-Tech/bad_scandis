/**
 * Zero-dependency Web Audio 16-bit FM/Chiptune Rock Soundtrack + Arcade SFX synthesizer.
 * Inspired by Yuzo Koshiro (Streets of Rage) and 1980s Bad Dudes synth rock!
 */

type MusicTheme = 'none' | 'title' | 'portland' | 'boss' | 'ebike' | 'victory';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private currentTheme: MusicTheme = 'none';
  private stepTimer: number | null = null;
  private stepIndex = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.65;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.52;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.65,
        this.ctx.currentTime,
        0.02
      );
    }
    return this.muted;
  }

  public playTheme(theme: MusicTheme): void {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.stepIndex = 0;
    if (theme === 'none') return;

    const bpm =
      theme === 'boss'
        ? 152
        : theme === 'ebike'
          ? 162
          : theme === 'portland'
            ? 136
            : theme === 'title'
              ? 122
              : 128;
    const stepMs = (60 / bpm / 4) * 1000;

    this.stepTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      this.tickMusicStep(theme, this.stepIndex++);
    }, stepMs);
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playSynthNote(
    midi: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    dest: AudioNode,
    detune = 0
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(this.midiToFreq(midi), now);
    if (detune) osc.detune.setValueAtTime(detune, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playDrum(kind: 'kick' | 'snare' | 'hat', dest: AudioNode): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      const bufferSize = this.ctx.sampleRate * (kind === 'snare' ? 0.11 : 0.04);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = kind === 'snare' ? 'bandpass' : 'highpass';
      filter.frequency.value = kind === 'snare' ? 1400 : 6500;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(kind === 'snare' ? 0.25 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'snare' ? 0.11 : 0.04));
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
    }
  }

  private tickMusicStep(theme: MusicTheme, step: number): void {
    if (!this.musicGain) return;
    const s = step % 32;

    if (theme === 'portland') {
      // Driving 16-bit rain-soaked street rock in E minor
      const bassLine = [
        40, 0, 40, 43, 40, 0, 47, 45, 43, 0, 43, 45, 47, 0, 45, 43,
        36, 0, 36, 40, 38, 0, 38, 43, 40, 0, 40, 47, 45, 43, 42, 38,
      ];
      const lead = [
        64, 0, 67, 0, 71, 69, 67, 0, 64, 0, 62, 64, 67, 0, 0, 0,
        72, 0, 71, 0, 69, 67, 64, 0, 67, 0, 71, 74, 76, 0, 0, 0,
      ];
      if (bassLine[s]) this.playSynthNote(bassLine[s], 0.14, 'sawtooth', 0.26, this.musicGain);
      if (lead[s]) this.playSynthNote(lead[s], 0.19, 'square', 0.14, this.musicGain, 4);
      if (s % 4 === 0 || s === 14 || s === 30) this.playDrum('kick', this.musicGain);
      if (s % 8 === 4) this.playDrum('snare', this.musicGain);
      if (s % 2 === 1) this.playDrum('hat', this.musicGain);
    } else if (theme === 'boss') {
      // Intense metal/synth boss groove in D minor
      const bass = [
        38, 38, 41, 38, 45, 38, 44, 38, 38, 38, 41, 45, 48, 45, 41, 40,
        34, 34, 38, 34, 41, 34, 40, 36, 36, 36, 40, 43, 46, 45, 43, 40,
      ];
      const lead = [
        74, 0, 77, 76, 74, 0, 72, 0, 69, 0, 72, 74, 77, 0, 81, 0,
        70, 0, 74, 72, 70, 0, 69, 0, 67, 69, 70, 72, 74, 0, 0, 0,
      ];
      if (bass[s]) this.playSynthNote(bass[s], 0.12, 'sawtooth', 0.3, this.musicGain);
      if (lead[s]) this.playSynthNote(lead[s], 0.15, 'square', 0.18, this.musicGain, -6);
      if (s % 2 === 0 && (s % 8 === 0 || s % 8 === 2 || s % 8 === 6)) {
        this.playDrum('kick', this.musicGain);
      }
      if (s % 8 === 4) this.playDrum('snare', this.musicGain);
      this.playDrum('hat', this.musicGain);
    } else if (theme === 'ebike') {
      // High-octane OutRun / synthwave joust
      const bass = [
        45, 45, 57, 45, 45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43,
        45, 45, 57, 45, 48, 48, 60, 48, 43, 43, 55, 43, 40, 40, 52, 40,
      ];
      const arp = [
        69, 72, 76, 81, 76, 72, 69, 76, 65, 69, 72, 77, 67, 71, 74, 79,
        69, 72, 76, 81, 72, 76, 79, 84, 74, 79, 83, 79, 76, 71, 67, 64,
      ];
      this.playSynthNote(bass[s], 0.1, 'sawtooth', 0.26, this.musicGain);
      if (s % 2 === 0) this.playSynthNote(arp[s], 0.12, 'square', 0.14, this.musicGain);
      if (s % 4 === 0) this.playDrum('kick', this.musicGain);
      if (s % 8 === 4) this.playDrum('snare', this.musicGain);
      if (s % 2 === 1) this.playDrum('hat', this.musicGain);
    } else if (theme === 'title') {
      // Heroic 80s arcade synth anthem
      const bass = [
        40, 0, 40, 0, 47, 0, 45, 0, 43, 0, 43, 0, 45, 0, 47, 0,
        36, 0, 36, 0, 43, 0, 40, 0, 38, 0, 38, 0, 45, 0, 47, 0,
      ];
      const lead = [
        64, 0, 0, 67, 71, 0, 76, 0, 74, 0, 71, 0, 67, 0, 69, 0,
        72, 0, 0, 71, 67, 0, 64, 0, 62, 0, 66, 0, 69, 0, 71, 0,
      ];
      if (bass[s]) this.playSynthNote(bass[s], 0.22, 'sawtooth', 0.22, this.musicGain);
      if (lead[s]) this.playSynthNote(lead[s], 0.28, 'triangle', 0.2, this.musicGain);
      if (s % 8 === 0) this.playDrum('kick', this.musicGain);
      if (s % 8 === 4) this.playDrum('snare', this.musicGain);
    } else if (theme === 'victory') {
      const fanfare = [
        64, 0, 67, 0, 71, 0, 76, 0, 76, 74, 76, 0, 79, 0, 0, 0,
        72, 0, 74, 0, 76, 0, 79, 0, 83, 0, 0, 0, 0, 0, 0, 0,
      ];
      if (fanfare[s]) this.playSynthNote(fanfare[s], 0.26, 'square', 0.16, this.musicGain);
      if (s % 4 === 0) this.playDrum('kick', this.musicGain);
    }
  }

  // --- Arcade SFX ---

  public playHit(heavy = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 180 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 45 : 75, now + (heavy ? 0.14 : 0.08));
    gain.gain.setValueAtTime(heavy ? 0.48 : 0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.15 : 0.09));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playDrum('snare', this.sfxGain);
  }

  public playBlaster(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playRailShot(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [1320, 660].forEach((startFreq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.31);
    });
  }

  public playWarp(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playGuitarRiff(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const notes = [40, 47, 52, 55]; // Em power chord frost ring
    notes.forEach((n, idx) => {
      setTimeout(() => {
        if (!this.sfxGain) return;
        this.playSynthNote(n, 0.35, 'sawtooth', 0.22, this.sfxGain, idx * 5);
      }, idx * 24);
    });
  }

  public playKegThrow(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.12);
    osc.frequency.linearRampToValueAtTime(190, now + 0.22);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playSuplexSlam(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.32);
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
    this.playDrum('kick', this.sfxGain);
    this.playDrum('snare', this.sfxGain);
  }

  public playOverdrive(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    [52, 59, 64, 71, 76].forEach((n, idx) => {
      setTimeout(() => {
        if (!this.sfxGain) return;
        this.playSynthNote(n, 0.32, 'sawtooth', 0.24, this.sfxGain);
      }, idx * 42);
    });
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playSynthNote(67, 0.1, 'square', 0.2, this.sfxGain);
    setTimeout(() => {
      if (this.sfxGain) this.playSynthNote(76, 0.18, 'square', 0.22, this.sfxGain);
    }, 70);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playMenuBlip(confirm = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playSynthNote(confirm ? 76 : 64, confirm ? 0.16 : 0.07, 'square', 0.2, this.sfxGain);
  }

  public playKO(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playGoChime(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    // Iconic 2-tone arcade GO! chime (G5 -> C6)
    this.playSynthNote(79, 0.11, 'square', 0.22, this.sfxGain);
    setTimeout(() => {
      if (this.sfxGain) this.playSynthNote(84, 0.22, 'square', 0.26, this.sfxGain);
    }, 95);
  }

  public playShellClink(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2950 + Math.random() * 450, now);
    osc.frequency.exponentialRampToValueAtTime(1600, now + 0.032);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  public setRainAmbience(active: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (active && !this.rainNode) {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.2;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 0.65;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.065;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.rainNode = src;
      this.rainGain = gain;
    } else if (!active && this.rainNode) {
      try {
        this.rainNode.stop();
      } catch {
        // already stopped
      }
      this.rainNode.disconnect();
      this.rainGain?.disconnect();
      this.rainNode = null;
      this.rainGain = null;
    }
  }

  public playThunder(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 1.15;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.exp(-i / (bufSize * 0.42));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.exponentialRampToValueAtTime(62, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }
}
