import argparse
import json
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / "audio" / "sfx"
SR = 44100


def write_wav(path: Path, samples: np.ndarray):
    clipped = np.clip(samples, -0.98, 0.98)
    stereo = np.stack([clipped, clipped], axis=-1) if clipped.ndim == 1 else clipped
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_ambient(duration: float):
    t = np.linspace(0, duration + 0.5, int((duration + 0.5) * SR), endpoint=False)
    freqs = [146.83, 220.0, 261.63, 329.63]
    sig = sum(np.sin(2 * np.pi * f * t) * (0.22 + 0.04 * np.sin(2 * np.pi * (0.08 + i * 0.03) * t)) for i, f in enumerate(freqs))
    fade_in = np.minimum(1.0, t / 1.2)
    fade_out = np.minimum(1.0, (duration + 0.5 - t) / 1.8)
    return sig * fade_in * fade_out * 0.4


def synth_whoosh(dur=0.42, f0=200.0, f1=880.0):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    env = np.sin(np.pi * t / dur) ** 1.6
    freq = np.linspace(f0, f1, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    noise = np.random.default_rng(42).normal(0, 0.25, len(t))
    return (0.45 * np.sin(phase) + noise) * env * 0.7


def synth_pop():
    dur = 0.16
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    freq = 680.0 + 580.0 * np.exp(-24 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-26 * t) * 0.75


def synth_chime():
    dur = 0.85
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sig = sum(np.sin(2 * np.pi * f * t) for f in [587.33, 880.0, 1174.66]) / 3.0
    return sig * np.exp(-4.5 * t) * 0.75


def synth_heartbeat():
    dur = 1.15
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sig = np.zeros_like(t)
    for center in [0.12, 0.34, 0.72, 0.94]:
        dt = t - center
        mask = (dt >= 0) & (dt < 0.18)
        f = 92.0 * np.exp(-10 * dt[mask]) + 40.0
        sig[mask] += np.sin(2 * np.pi * f * dt[mask]) * np.exp(-22 * dt[mask]) * 0.9
    return sig


def synth_stress_pulse():
    dur = 0.65
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    env = np.sin(np.pi * t / dur) ** 1.4
    return (np.sin(2 * np.pi * 110 * t) * 0.6 + np.sin(2 * np.pi * 165 * t) * 0.3) * env * 0.75


def synth_synapse_snap():
    dur = 0.22
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    noise = np.random.default_rng(7).normal(0, 0.5, len(t))
    return (noise + np.sin(2 * np.pi * 920 * t) * 0.4) * np.exp(-22 * t) * 0.7


def synth_calm_resolve():
    dur = 1.1
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sig = sum(np.sin(2 * np.pi * f * t) for f in [293.66, 440.0, 587.33, 739.99]) / 4.0
    env = np.minimum(1.0, t / 0.15) * np.exp(-2.8 * t)
    return sig * env * 0.75


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["en", "es"], required=True)
    args = parser.parse_args()

    SFX_DIR.mkdir(parents=True, exist_ok=True)
    cap_path = ROOT / f"captions_{args.lang}.json"
    shots_path = ROOT / "config" / "shots.json"

    cap_data = json.loads(cap_path.read_text(encoding="utf-8"))
    duration = float(cap_data["duration"])
    shots_cfg = json.loads(shots_path.read_text(encoding="utf-8"))

    write_wav(SFX_DIR / f"ambient_pad_{args.lang}.wav", synth_ambient(duration))
    write_wav(SFX_DIR / "whoosh_in.wav", synth_whoosh(0.42, 200, 880))
    write_wav(SFX_DIR / "whip_pan.wav", synth_whoosh(0.26, 360, 1250))
    write_wav(SFX_DIR / "pop_ui.wav", synth_pop())
    write_wav(SFX_DIR / "neural_chime.wav", synth_chime())
    write_wav(SFX_DIR / "heartbeat_thump.wav", synth_heartbeat())
    write_wav(SFX_DIR / "stress_pulse.wav", synth_stress_pulse())
    write_wav(SFX_DIR / "synapse_snap.wav", synth_synapse_snap())
    write_wav(SFX_DIR / "calm_resolve.wav", synth_calm_resolve())

    cues = []
    for shot in shots_cfg["shots"]:
        for item in shot.get("sfx", []):
            cues.append({
                "file": item["file"],
                "time": round(float(item["atNorm"]) * duration, 3),
            })

    manifest_path = SFX_DIR / f"sfx_manifest_{args.lang}.json"
    manifest_path.write_text(json.dumps({"duration": duration, "cues": cues}, indent=2), encoding="utf-8")
    print(f"[sfx] Synthesized WAV stems & {len(cues)} cues -> {manifest_path}")


if __name__ == "__main__":
    main()
