#!/usr/bin/env python3
"""Generate subtle, tasteful procedural audio cues for the Kompass pitch video:
1. merge.wav: soft rising shimmer + warm crystalline harmonic bloom on the icon merge.
2. tap.wav: crisp, subtle tactile pop on the Kompass icon tap.
"""
import math
import os
import struct
import wave

SAMPLE_RATE = 48000
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
os.makedirs(OUT_DIR, exist_ok=True)


def write_wav(filename: str, samples: list[float]) -> None:
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            clamped = max(-0.98, min(0.98, s))
            val = int(clamped * 32767)
            frames.extend(struct.pack("<hh", val, val))
        wf.writeframes(bytes(frames))
    print(f"Wrote {path} ({len(samples) / SAMPLE_RATE:.2f}s)")


def make_merge_chime() -> list[float]:
    duration = 1.6
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    # Soft harmonic fifth + ninth chord (C5, G5, D6, E6) with warm attack and long silk tail
    notes = [
        (523.25, 0.24, 0.015, 2.6),
        (783.99, 0.17, 0.025, 3.0),
        (1174.66, 0.11, 0.04, 3.6),
        (1318.51, 0.07, 0.055, 4.2),
        (261.63, 0.16, 0.01, 2.2),  # warm C4 foundation
    ]
    for i in range(n):
        t = i / SAMPLE_RATE
        # Subtle soft shimmer sweep leading into impact at t=0.06
        sample = 0.0
        for freq, amp, delay, decay in notes:
            dt = t - delay
            if dt <= 0:
                continue
            attack = 1.0 - math.exp(-dt / 0.018)
            env = attack * math.exp(-dt * decay)
            # Gentle harmonic detune for warmth
            sample += amp * env * (
                0.78 * math.sin(2 * math.pi * freq * dt)
                + 0.22 * math.sin(2 * math.pi * (freq * 1.0025) * dt)
            )
        # Soft sub thump right at contact
        if t < 0.25:
            thump_freq = 140.0 * math.exp(-t * 14.0) + 55.0
            thump_env = (1.0 - math.exp(-t / 0.004)) * math.exp(-t * 18.0)
            sample += 0.22 * thump_env * math.sin(2 * math.pi * thump_freq * t)
        # Fade out cleanly at end
        if t > duration - 0.15:
            sample *= max(0.0, (duration - t) / 0.15)
        out[i] = sample * 0.55
    return out


def make_tap_click() -> list[float]:
    duration = 0.18
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        # Crisp tactile pop: pitch drops smoothly 920 Hz -> 340 Hz in 35ms
        freq = 340.0 + 580.0 * math.exp(-t * 70.0)
        env = (1.0 - math.exp(-t / 0.002)) * math.exp(-t * 42.0)
        tone = math.sin(2 * math.pi * freq * t)
        overtone = 0.28 * math.sin(2 * math.pi * (freq * 2.02) * t) * math.exp(-t * 85.0)
        out[i] = (tone + overtone) * env * 0.48
    return out


if __name__ == "__main__":
    write_wav("merge.wav", make_merge_chime())
    write_wav("tap.wav", make_tap_click())
