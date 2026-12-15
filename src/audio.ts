import { Howl, Howler } from 'howler';

type SfxKey =
  | 'impact_heavy'
  | 'impact_rock'
  | 'impact_metal'
  | 'shovel'
  | 'wheelbarrow'
  | 'launcher'
  | 'cash'
  | 'upgrade'
  | 'click';

export class AudioManager {
  private bgm: Howl | null = null;
  private rainLoop: Howl | null = null;
  private sfx: Partial<Record<SfxKey, Howl>> = {};
  private unlocked = false;
  private muted = false;
  private rainTargetVol = 0;
  private rainCurrentVol = 0;
  private lastImpactTime = 0;

  constructor() {
    // Lazy-init Howls after first user gesture so autoplay policies never complain.
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;

    this.bgm = new Howl({
      src: ['assets/audio/bgm_quarry.mp3'],
      loop: true,
      volume: 0.28,
    });
    this.rainLoop = new Howl({
      src: ['assets/audio/sfx_rain_loop.wav'],
      loop: true,
      volume: 0.0,
    });

    const map: Record<SfxKey, { src: string; vol: number }> = {
      impact_heavy: { src: 'assets/audio/sfx_impact_heavy.wav', vol: 0.55 },
      impact_rock: { src: 'assets/audio/sfx_impact_rock.wav', vol: 0.42 },
      impact_metal: { src: 'assets/audio/sfx_impact_metal.wav', vol: 0.48 },
      shovel: { src: 'assets/audio/sfx_shovel.wav', vol: 0.45 },
      wheelbarrow: { src: 'assets/audio/sfx_wheelbarrow.wav', vol: 0.55 },
      launcher: { src: 'assets/audio/sfx_launcher.wav', vol: 0.52 },
      cash: { src: 'assets/audio/sfx_cash.wav', vol: 0.44 },
      upgrade: { src: 'assets/audio/sfx_upgrade.wav', vol: 0.55 },
      click: { src: 'assets/audio/sfx_click.wav', vol: 0.35 },
    };

    for (const [k, cfg] of Object.entries(map) as [SfxKey, { src: string; vol: number }][]) {
      this.sfx[k] = new Howl({ src: [cfg.src], volume: cfg.vol });
    }

    Howler.mute(this.muted);
    this.bgm.play();
    this.rainLoop.play();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    return this.muted;
  }

  public play(key: SfxKey, rateJitter = 0.08, volumeScale = 1.0): void {
    if (!this.unlocked || this.muted) return;
    const howl = this.sfx[key];
    if (!howl) return;

    // Rate-limit rapid impact sounds so conveyor avalanches sound punchy, not muddy
    if (key === 'impact_heavy' || key === 'impact_rock' || key === 'impact_metal') {
      const now = performance.now();
      if (now - this.lastImpactTime < 55) return;
      this.lastImpactTime = now;
    }

    const id = howl.play();
    const rate = 1 + (Math.random() * 2 - 1) * rateJitter;
    howl.rate(rate, id);
    if (volumeScale !== 1.0) {
      howl.volume(Math.min(1, howl.volume() * volumeScale), id);
    }
  }

  public setRainIntensity(intensity: number): void {
    this.rainTargetVol = Math.max(0, Math.min(1, intensity)) * 0.42;
  }

  public update(dt: number): void {
    if (!this.unlocked || !this.rainLoop) return;
    const diff = this.rainTargetVol - this.rainCurrentVol;
    if (Math.abs(diff) > 0.002) {
      this.rainCurrentVol += diff * Math.min(1, dt * 2.5);
      this.rainLoop.volume(this.rainCurrentVol);
    }
  }
}
