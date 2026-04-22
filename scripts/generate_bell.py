"""Generate a short bell/chime WAV file into public/bell.wav.

Additive synthesis with inharmonic partials and exponential decay to
produce a pleasant, attention-grabbing chime without being harsh.
"""

from __future__ import annotations

import math
import os
import struct
import wave

SAMPLE_RATE = 44100
DURATION = 2.2  # seconds
OUT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "public",
    "bell.wav",
)


def synth_bell() -> bytes:
    n = int(SAMPLE_RATE * DURATION)
    # Partials tuned to feel bell-like: base ~ A5 (880 Hz) with inharmonic overtones.
    partials = [
        # (frequency Hz, initial amplitude, decay tau seconds)
        (880.0, 1.00, 1.20),
        (1320.0, 0.55, 0.90),
        (1760.0, 0.40, 0.70),
        (2640.0, 0.22, 0.45),
        (3520.0, 0.12, 0.30),
    ]
    # Short attack to avoid click
    attack = int(0.005 * SAMPLE_RATE)
    samples = []
    for i in range(n):
        t = i / SAMPLE_RATE
        s = 0.0
        for freq, amp, tau in partials:
            s += amp * math.exp(-t / tau) * math.sin(2 * math.pi * freq * t)
        if i < attack:
            s *= i / attack
        samples.append(s)

    peak = max(abs(x) for x in samples) or 1.0
    scale = 0.85 / peak
    frames = bytearray()
    for s in samples:
        v = int(max(-1.0, min(1.0, s * scale)) * 32767)
        frames += struct.pack("<h", v)
    return bytes(frames)


def main() -> None:
    data = synth_bell()
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with wave.open(OUT_PATH, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(data)
    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Wrote {OUT_PATH} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
