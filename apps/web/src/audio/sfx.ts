/**
 * 零外部音频依赖的 Web Audio 轻量魔兽氛围合成音效 + 可选营地/团战 BGM 模块。
 * 自动捕获浏览器自动播放限制或无声环境异常，绝不向控制台抛出噪音。
 */

class RaidSfxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEnabled = false;
  private bgmScene: 'camp' | 'combat' = 'camp';
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (next) this.stopBgmLoop();
    else if (this.bgmEnabled) this.startBgmLoop();
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled && !this.muted) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
    return this.bgmEnabled;
  }

  setBgmScene(scene: 'camp' | 'combat'): void {
    if (this.bgmScene === scene) return;
    this.bgmScene = scene;
    this.bgmStep = 0;
    if (this.bgmEnabled && !this.muted) {
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // 忽略自动播放限制或音频设备异常
    }
  }

  private startBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null) return;
    // 营地：温暖的艾泽拉斯酒馆五声竖琴分解和弦；团战：紧凑低音战鼓与号角律动
    const campNotes = [293.66, 349.23, 440, 523.25, 440, 392, 329.63, 293.66];
    const combatBass = [146.83, 146.83, 174.61, 146.83, 196.0, 174.61, 130.81, 146.83];

    const stepMs = this.bgmScene === 'combat' ? 420 : 680;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      if (this.bgmScene === 'camp') {
        const n = campNotes[this.bgmStep % campNotes.length]!;
        this.tone(n, 0.55, 'triangle', 0.022, 0);
        if (this.bgmStep % 4 === 0) {
          this.tone(n / 2, 1.1, 'sine', 0.018, 0);
        }
      } else {
        const b = combatBass[this.bgmStep % combatBass.length]!;
        this.tone(b, 0.24, 'sawtooth', 0.02, 0);
        if (this.bgmStep % 2 === 0) {
          this.tone(73.42, 0.16, 'triangle', 0.032, 0);
        }
      }
      this.bgmStep += 1;
    }, stepMs);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playCommandMacro(): void {
    this.tone(523.25, 0.11, 'triangle', 0.08, 0);
    this.tone(783.99, 0.14, 'triangle', 0.07, 0.05);
  }

  playDbmWarn(): void {
    this.tone(330, 0.14, 'sawtooth', 0.045, 0);
    this.tone(293.66, 0.18, 'sawtooth', 0.045, 0.15);
  }

  playPullHorn(): void {
    this.tone(220, 0.25, 'triangle', 0.08, 0);
    this.tone(329.63, 0.25, 'triangle', 0.07, 0.1);
    this.tone(440, 0.35, 'triangle', 0.08, 0.2);
  }

  playLootReveal(): void {
    this.tone(523.25, 0.18, 'sine', 0.07, 0);
    this.tone(659.25, 0.18, 'sine', 0.07, 0.09);
    this.tone(783.99, 0.2, 'sine', 0.07, 0.18);
    this.tone(1046.5, 0.34, 'sine', 0.08, 0.27);
  }

  playCodexUnlock(): void {
    this.tone(587.33, 0.16, 'triangle', 0.07, 0);
    this.tone(880, 0.28, 'triangle', 0.08, 0.12);
  }

  playBloodlust(): void {
    this.tone(196, 0.25, 'sawtooth', 0.06, 0);
    this.tone(293.66, 0.28, 'sawtooth', 0.07, 0.08);
    this.tone(392, 0.32, 'triangle', 0.08, 0.16);
    this.tone(587.33, 0.45, 'triangle', 0.09, 0.24);
  }

  playGavel(): void {
    this.tone(150, 0.08, 'square', 0.08, 0);
    this.tone(110, 0.1, 'triangle', 0.07, 0.04);
    this.tone(880, 0.14, 'sine', 0.05, 0.1);
  }

  playRescue(): void {
    this.tone(659.25, 0.14, 'sine', 0.07, 0);
    this.tone(987.77, 0.22, 'sine', 0.08, 0.07);
  }
}

export const raidSfx = new RaidSfxEngine();
