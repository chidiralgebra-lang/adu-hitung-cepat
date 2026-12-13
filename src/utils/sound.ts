const MATCH_BGM_SRC = '/assets/aistudio/Calculated_Panic_ba6ea62f.mp3';
const VICTORY_BGM_SRC = '/assets/aistudio/Kamulah_Pemenangnya_d1831942.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private bgm: HTMLAudioElement | null = null;
  private victoryAudio: HTMLAudioElement | null = null;

  private getBgm(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgm) {
      const audio = new Audio(MATCH_BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.45;
      audio.muted = this.muted;
      this.bgm = audio;
    }
    return this.bgm;
  }

  private getVictoryAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.victoryAudio) {
      const audio = new Audio(VICTORY_BGM_SRC);
      audio.loop = false;
      audio.preload = 'auto';
      audio.volume = 0.85;
      audio.muted = this.muted;
      this.victoryAudio = audio;
    }
    return this.victoryAudio;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
    }
    if (this.victoryAudio) {
      this.victoryAudio.muted = muted;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Start looping match soundtrack from the beginning (call on user click) */
  public startMatchMusic(): void {
    this.stopVictoryTrack();
    // Preload victory audio element during user gesture so it plays smoothly later
    this.getVictoryAudio();
    const audio = this.getBgm();
    if (!audio) return;
    audio.muted = this.muted;
    audio.loop = true;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  /** Pause match soundtrack without resetting position (e.g. during Teacher Panel / Pause) */
  public pauseMatchMusic(): void {
    if (!this.bgm) return;
    if (!this.bgm.paused) {
      this.bgm.pause();
    }
  }

  /** Resume match soundtrack when gameplay resumes */
  public resumeMatchMusic(): void {
    const audio = this.getBgm();
    if (!audio) return;
    audio.muted = this.muted;
    if (audio.paused) {
      audio.play().catch(() => {});
    }
  }

  /** Completely stop and rewind match soundtrack (on Victory or Return to Lobby) */
  public stopMatchMusic(): void {
    if (!this.bgm) return;
    this.bgm.pause();
    this.bgm.currentTime = 0;
  }

  /** Play the celebration anthem immediately when the Victory screen appears */
  public playVictoryTrack(): void {
    this.stopMatchMusic();
    const audio = this.getVictoryAudio();
    if (!audio) return;
    audio.muted = this.muted;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  /** Stop and rewind victory audio when starting a new match or returning to lobby */
  public stopVictoryTrack(): void {
    if (!this.victoryAudio) return;
    this.victoryAudio.pause();
    this.victoryAudio.currentTime = 0;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public unlock(): void {
    this.getContext();
  }

  /** Soft tactile keypad click */
  public playKeyClick(isAction = false): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAction ? 520 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(isAction ? 320 : 410, now + 0.045);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Cheerful rising chord chime for correct answers */
  public playCorrect(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.055;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  /** Low gentle buzzer for wrong answers */
  public playWrong(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const tones = [
      { freq: 195, start: 0, dur: 0.14 },
      { freq: 145, start: 0.11, dur: 0.22 },
    ];

    tones.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + start;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.88, t + dur);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + dur + 0.01);
    });
  }

  /** Tense countdown tick when time < 10 seconds */
  public playUrgentTick(secondsLeft: number): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Pitch rises gently as clock approaches 0
    const urgencyBoost = Math.max(0, 10 - secondsLeft) * 45;
    osc.type = 'square';
    osc.frequency.setValueAtTime(760 + urgencyBoost, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Descending dramatic tone when a team runs out of time */
  public playEliminated(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63]; // G4, F4, Eb4, C4

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.11;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  /** Celebratory victory fanfare */
  public playVictory(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const melody = [
      { freq: 523.25, start: 0.0, dur: 0.14 }, // C5
      { freq: 659.25, start: 0.13, dur: 0.14 }, // E5
      { freq: 783.99, start: 0.26, dur: 0.14 }, // G5
      { freq: 1046.5, start: 0.4, dur: 0.48 }, // C6
      { freq: 783.99, start: 0.4, dur: 0.48 }, // G5 harmony
      { freq: 659.25, start: 0.4, dur: 0.48 }, // E5 harmony
    ];

    melody.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + start;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  /** Match start whistle/bell */
  public playStart(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.065;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}

export const soundEngine = new SoundEngine();
