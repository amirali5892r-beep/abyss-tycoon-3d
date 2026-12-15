"""Synthesize layered procedural WAV sound effects for Abyss Tycoon 3D."""
import os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 44100


def save_wav(name, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    wavfile.write(os.path.join(OUT_DIR, name), SR, pcm)
    print(f"Wrote {name} ({len(samples)/SR:.2f}s)")


def lowpass(x, cutoff, order=3):
    b, a = butter(order, min(cutoff / (SR * 0.5), 0.99), btype='low')
    return lfilter(b, a, x)


def bandpass(x, lo, hi, order=2):
    b, a = butter(order, [max(lo / (SR * 0.5), 0.001), min(hi / (SR * 0.5), 0.99)], btype='band')
    return lfilter(b, a, x)


def gen_pit_thud_heavy():
    # Deep resonant quarry impact + gravel scatter + echo tail
    rng = np.random.default_rng(101)
    dur = 0.85
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Pitch-dropping sub punch
    freq = 92.0 * np.exp(-t * 8.5) + 34.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 5.2) * 0.78
    # Crunchy rock transient
    noise = rng.standard_normal(len(t))
    crunch = lowpass(noise, 1400) * np.exp(-t * 16.0) * 0.55
    # Pit canyon reverb-like delayed thump
    echo_delay = int(0.14 * SR)
    echo = np.zeros_like(t)
    echo[echo_delay:] = (sub[:-echo_delay] * 0.32 + lowpass(crunch[:-echo_delay], 700) * 0.25)
    mix = sub + crunch + echo
    save_wav("sfx_impact_heavy.wav", mix * 0.85)


def gen_pit_thud_rock():
    rng = np.random.default_rng(102)
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 145.0 * np.exp(-t * 12.0) + 55.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 9.0) * 0.65
    noise = rng.standard_normal(len(t))
    gravel = bandpass(noise, 400, 2600) * np.exp(-t * 11.0) * 0.55
    save_wav("sfx_impact_rock.wav", (body + gravel) * 0.8)


def gen_pit_clang():
    # Metallic girder / scrap iron hitting the pit bottom
    rng = np.random.default_rng(103)
    dur = 0.75
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freqs = [312, 487, 742, 1190, 1680]
    metal = np.zeros_like(t)
    for i, f in enumerate(freqs):
        metal += np.sin(2 * np.pi * f * t) * np.exp(-t * (4.5 + i * 1.4)) * (0.32 / (i + 1))
    thud = np.sin(2 * np.pi * 88 * t) * np.exp(-t * 10.0) * 0.45
    hit = bandpass(rng.standard_normal(len(t)), 900, 4000) * np.exp(-t * 28.0) * 0.4
    save_wav("sfx_impact_metal.wav", (metal + thud + hit) * 0.85)


def gen_shovel_toss():
    rng = np.random.default_rng(104)
    dur = 0.30
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Whoosh + granular dirt scrape
    noise = rng.standard_normal(len(t))
    scrape = bandpass(noise, 600, 2800) * np.sin(np.pi * np.clip(t / 0.22, 0, 1)) * np.exp(-t * 7.0)
    whoosh = lowpass(noise, 550) * np.sin(np.pi * t / dur) * 0.65
    save_wav("sfx_shovel.wav", (scrape * 0.55 + whoosh * 0.6) * 0.85)


def gen_wheelbarrow_dump():
    rng = np.random.default_rng(105)
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Rolling rumble + tumbling gravel avalanche
    noise = rng.standard_normal(len(t))
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    rumble = lowpass(noise, 480) * env * 0.7
    clatter = bandpass(noise, 800, 3200) * env * (0.45 + 0.3 * np.sin(2 * np.pi * 18 * t))
    save_wav("sfx_wheelbarrow.wav", (rumble + clatter * 0.55) * 0.85)


def gen_launcher_fire():
    rng = np.random.default_rng(106)
    dur = 0.42
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Pneumatic air pop + deep thump
    freq = 220.0 * np.exp(-t * 18.0) + 52.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    thump = np.sin(phase) * np.exp(-t * 9.5) * 0.8
    hiss = bandpass(rng.standard_normal(len(t)), 1400, 5200) * np.exp(-t * 14.0) * 0.45
    save_wav("sfx_launcher.wav", (thump + hiss) * 0.85)


def gen_cash_register():
    # Crisp mechanical ka-ching bell
    dur = 0.72
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(107)
    # Mechanical drawer click at 0.0s
    click = bandpass(rng.standard_normal(len(t)), 1200, 4500) * np.exp(-t * 65.0) * 0.5
    # Bright bell chime starting at 0.07s
    t_bell = np.maximum(t - 0.07, 0.0)
    gate = (t >= 0.07).astype(float)
    bell = (
        np.sin(2 * np.pi * 1568.0 * t_bell) * 0.42
        + np.sin(2 * np.pi * 2349.3 * t_bell) * 0.30
        + np.sin(2 * np.pi * 3136.0 * t_bell) * 0.18
        + np.sin(2 * np.pi * 4698.6 * t_bell) * 0.10
    ) * np.exp(-t_bell * 5.2) * gate
    save_wav("sfx_cash.wav", (click + bell) * 0.82)


def gen_upgrade_chime():
    # Satisfying ascending major triad arpeggio
    dur = 0.68
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    notes = [(0.0, 523.25), (0.09, 659.25), (0.18, 783.99), (0.28, 1046.5)]
    out = np.zeros_like(t)
    for start, f in notes:
        dt = np.maximum(t - start, 0.0)
        mask = (t >= start).astype(float)
        sig = (np.sin(2 * np.pi * f * dt) + 0.35 * np.sin(2 * np.pi * f * 2 * dt)) * np.exp(-dt * 6.5) * mask
        out += sig * 0.32
    save_wav("sfx_upgrade.wav", out * 0.85)


def gen_ui_click():
    dur = 0.08
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.sin(2 * np.pi * 720 * t) * np.exp(-t * 55.0) * 0.6
    save_wav("sfx_click.wav", sig)


def gen_rain_loop():
    # Seamless 4-second steady rain ambience loop
    rng = np.random.default_rng(108)
    dur = 4.0
    n = int(SR * dur)
    noise = rng.standard_normal(n)
    rain = bandpass(noise, 450, 4800, order=2) * 0.28 + lowpass(noise, 320, order=2) * 0.20
    # Crossfade ends for seamless looping
    fade = int(0.15 * SR)
    ramp = np.linspace(0, 1, fade)
    rain[:fade] = rain[:fade] * ramp + rain[-fade:] * (1 - ramp)
    rain = rain[:-fade]
    save_wav("sfx_rain_loop.wav", rain * 0.75)


if __name__ == "__main__":
    gen_pit_thud_heavy()
    gen_pit_thud_rock()
    gen_pit_clang()
    gen_shovel_toss()
    gen_wheelbarrow_dump()
    gen_launcher_fire()
    gen_cash_register()
    gen_upgrade_chime()
    gen_ui_click()
    gen_rain_loop()
    print("All SFX generated successfully.")
