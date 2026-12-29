#!/usr/bin/env python3
"""
Solstice Sound Library Generator
--------------------------------
Deterministic pure-Python DSP synthesizer producing 8 warm, acoustic-inspired,
clip-free WAV assets (22050 Hz, 16-bit mono PCM) for the Solstice daily routines app.

Outputs (written to ../assets/sounds/):
  1. tap_wood.wav          (~0.095s) Soft hollow rosewood marimba tap
  2. habit_complete.wav    (~0.68s)  Warm kalimba/celesta rising major-9th chime
  3. ritual_start.wav      (~1.40s)  Resonant Tibetan singing bowl warm shimmer swell
  4. step_transition.wav   (~0.55s)  Serene water-droplet & glass-chime soft glide
  5. ritual_complete.wav   (~2.10s)  Lush pentatonic harp/celesta bloom arpeggio
  6. ambient_morning.wav   (~6.00s)  Seamless loop: sunlit warm major pad + morning breeze
  7. ambient_afternoon.wav (~6.00s)  Seamless loop: eucalyptus breeze + crystalline wash
  8. ambient_evening.wav   (~6.00s)  Seamless loop: cozy velvet twilight fifth drone + hush

No external pip dependencies required (Python 3 standard library only).
"""

from __future__ import annotations

import array
import math
import os
import random
import wave
from pathlib import Path
from typing import List, Sequence, Tuple

SAMPLE_RATE = 22050
TWO_PI = 2.0 * math.pi
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT_DIR / "assets" / "sounds"


# ---------------------------------------------------------------------------
# Core DSP utilities
# ---------------------------------------------------------------------------


def quantize_loop_freq(freq: float, duration: float) -> float:
    """Snap frequency to an exact integer number of cycles over `duration`."""
    cycles = max(1, round(freq * duration))
    return cycles / duration


def soft_clip(samples: List[float], drive: float = 1.0) -> List[float]:
    """Gentle warm tanh saturation to guarantee zero harsh digital clipping."""
    if drive == 1.0:
        return [math.tanh(x) for x in samples]
    inv = 1.0 / math.tanh(drive)
    return [math.tanh(x * drive) * inv for x in samples]


def remove_dc(samples: List[float], periodic: bool = False) -> List[float]:
    if not samples:
        return samples
    # 1-pole DC blocker (~15 Hz corner at 22050 Hz) + exact mean removal
    r = 0.9955
    x_prev = 0.0
    y_prev = 0.0
    if periodic:
        # Warm-start filter state using the tail of the loop so i=0 is in exact steady state
        warm = min(len(samples), 4096)
        for x in samples[-warm:]:
            y_prev = x - x_prev + r * y_prev
            x_prev = x
    out = [0.0] * len(samples)
    for i, x in enumerate(samples):
        y = x - x_prev + r * y_prev
        out[i] = y
        x_prev = x
        y_prev = y
    mean = sum(out) / len(out)
    if abs(mean) < 1e-9:
        return out
    return [x - mean for x in out]


def normalize_peak(samples: List[float], target_db: float) -> List[float]:
    """Scale signal cleanly so its absolute peak matches `target_db` (< 0 dBFS)."""
    peak = max((abs(x) for x in samples), default=0.0)
    if peak < 1e-12:
        return samples
    target_lin = 10.0 ** (target_db / 20.0)
    scale = target_lin / peak
    return [x * scale for x in samples]


def apply_fade(samples: List[float], fade_in_s: float, fade_out_s: float) -> List[float]:
    """Raised-cosine fade-in and fade-out for strictly click-free edges."""
    n = len(samples)
    fi = min(n, int(fade_in_s * SAMPLE_RATE))
    fo = min(n, int(fade_out_s * SAMPLE_RATE))
    out = list(samples)
    for i in range(fi):
        g = 0.5 * (1.0 - math.cos(math.pi * i / max(1, fi)))
        out[i] *= g
    for i in range(fo):
        idx = n - 1 - i
        g = 0.5 * (1.0 - math.cos(math.pi * i / max(1, fo)))
        out[idx] *= g
    if n > 0:
        out[0] = 0.0
        out[-1] = 0.0
    return out


def biquad_lowpass(samples: Sequence[float], cutoff_hz: float, q: float = 0.707) -> List[float]:
    """Audio EQ Cookbook 2nd-order low-pass filter."""
    w0 = TWO_PI * min(cutoff_hz, SAMPLE_RATE * 0.45) / SAMPLE_RATE
    cos_w0 = math.cos(w0)
    alpha = math.sin(w0) / (2.0 * max(0.1, q))
    b0 = (1.0 - cos_w0) * 0.5
    b1 = 1.0 - cos_w0
    b2 = (1.0 - cos_w0) * 0.5
    a0 = 1.0 + alpha
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha

    b0 /= a0
    b1 /= a0
    b2 /= a0
    a1 /= a0
    a2 /= a0

    out = [0.0] * len(samples)
    x1 = x2 = y1 = y2 = 0.0
    for i, x0 in enumerate(samples):
        y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        out[i] = y0
        x2, x1 = x1, x0
        y2, y1 = y1, y0
    return out


def biquad_bandpass(samples: Sequence[float], center_hz: float, q: float = 1.2) -> List[float]:
    """Audio EQ Cookbook constant-skirt-gain band-pass filter."""
    w0 = TWO_PI * min(center_hz, SAMPLE_RATE * 0.45) / SAMPLE_RATE
    cos_w0 = math.cos(w0)
    alpha = math.sin(w0) / (2.0 * max(0.1, q))
    b0 = alpha
    b1 = 0.0
    b2 = -alpha
    a0 = 1.0 + alpha
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha

    b0 /= a0
    b1 /= a0
    b2 /= a0
    a1 /= a0
    a2 /= a0

    out = [0.0] * len(samples)
    x1 = x2 = y1 = y2 = 0.0
    for i, x0 in enumerate(samples):
        y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        out[i] = y0
        x2, x1 = x1, x0
        y2, y1 = y1, y0
    return out


def generate_pink_noise(num_samples: int, rng: random.Random) -> List[float]:
    """Paul Kellet's smooth 1/f pink noise filter."""
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    out = [0.0] * num_samples
    for i in range(num_samples):
        white = rng.uniform(-1.0, 1.0)
        b0 = 0.99886 * b0 + white * 0.0555179
        b1 = 0.99332 * b1 + white * 0.0750759
        b2 = 0.96900 * b2 + white * 0.1538520
        b3 = 0.86650 * b3 + white * 0.3104856
        b4 = 0.55000 * b4 + white * 0.5329522
        b5 = -0.7616 * b5 - white * 0.0168980
        pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
        b6 = white * 0.115926
        out[i] = pink
    return out


def generate_brown_noise(num_samples: int, rng: random.Random) -> List[float]:
    """Warm leaky-integrator Brownian noise for hearth/twilight hush."""
    acc = 0.0
    out = [0.0] * num_samples
    for i in range(num_samples):
        white = rng.uniform(-1.0, 1.0)
        acc = (acc + 0.045 * white) * 0.992
        out[i] = acc * 2.4
    return out


def add_warm_room(samples: Sequence[float], wet: float = 0.24, damping_hz: float = 3200.0) -> List[float]:
    """Subtle acoustic sunlit-room early reflections & short warm tail."""
    n = len(samples)
    taps: List[Tuple[float, float]] = [
        (0.019, 0.42),
        (0.031, 0.33),
        (0.047, 0.25),
        (0.067, 0.19),
        (0.089, 0.13),
        (0.119, 0.09),
        (0.157, 0.06),
    ]
    wet_buf = [0.0] * n
    for delay_s, gain in taps:
        d = int(delay_s * SAMPLE_RATE)
        if d >= n:
            continue
        for i in range(d, n):
            wet_buf[i] += samples[i - d] * gain
    wet_buf = biquad_lowpass(wet_buf, damping_hz, q=0.707)
    return [samples[i] + wet * wet_buf[i] for i in range(n)]


def seamless_noise_loop(noise_ext: Sequence[float], loop_samples: int, xfade_samples: int) -> List[float]:
    """
    Wrap an extended noise buffer (length >= loop_samples + xfade_samples)
    into a seamless `loop_samples`-length loop using an equal-power cosine crossfade.
    """
    out = list(noise_ext[:loop_samples])
    for i in range(xfade_samples):
        theta = (math.pi * 0.5) * (i / xfade_samples)
        fade_in = math.sin(theta)
        fade_out = math.cos(theta)
        out[i] = out[i] * fade_in + noise_ext[loop_samples + i] * fade_out
    return out


# ---------------------------------------------------------------------------
# 1. tap_wood.wav (~0.095s)
# ---------------------------------------------------------------------------


def synth_tap_wood() -> List[float]:
    """Soft hollow rosewood marimba / woodblock tap."""
    rng = random.Random(101)
    duration = 0.095
    n = int(duration * SAMPLE_RATE)
    buf = [0.0] * n

    # Felt mallet micro-knock noise (band-passed woody transient)
    raw_noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    mallet_noise = biquad_bandpass(raw_noise, 1050.0, q=1.8)

    f0 = 392.0  # G4 rosewood fundamental
    phase0 = 0.0
    phase_sub = 0.0
    phase2 = 0.0
    phase4 = 0.0

    for i in range(n):
        t = i / SAMPLE_RATE
        # Subtle downward wood-knock pitch bend in the first 6ms
        f_inst = f0 + 24.0 * math.exp(-t / 0.0038)
        phase0 += TWO_PI * f_inst / SAMPLE_RATE
        phase_sub += TWO_PI * (f0 * 0.5) / SAMPLE_RATE
        phase2 += TWO_PI * (f0 * 2.0) / SAMPLE_RATE
        phase4 += TWO_PI * (f0 * 3.96) / SAMPLE_RATE  # classic marimba overtone

        attack = 1.0 - math.exp(-t / 0.0018)
        env0 = attack * math.exp(-t / 0.022)
        env_sub = attack * math.exp(-t / 0.019)
        env2 = attack * math.exp(-t / 0.011)
        env4 = attack * math.exp(-t / 0.0065)
        env_knock = (1.0 - math.exp(-t / 0.0008)) * math.exp(-t / 0.0035)

        sample = (
            1.00 * env0 * math.sin(phase0)
            + 0.24 * env_sub * math.sin(phase_sub)
            + 0.20 * env2 * math.sin(phase2)
            + 0.14 * env4 * math.sin(phase4)
            + 0.22 * env_knock * mallet_noise[i]
        )
        buf[i] = sample

    buf = biquad_lowpass(buf, 4200.0, q=0.707)
    buf = remove_dc(buf)
    buf = apply_fade(buf, 0.0015, 0.018)
    buf = soft_clip(buf, 1.05)
    return normalize_peak(buf, -4.5)


# ---------------------------------------------------------------------------
# 2. habit_complete.wav (~0.68s)
# ---------------------------------------------------------------------------


def synth_habit_complete() -> List[float]:
    """Warm kalimba/celesta rising major-9th chime (C5 -> E5 -> G5 -> D6)."""
    rng = random.Random(202)
    duration = 0.68
    n = int(duration * SAMPLE_RATE)
    buf = [0.0] * n

    notes = [
        # (start_s, freq_hz, amp, decay_s)
        (0.000, 523.25, 0.85, 0.24),  # C5
        (0.068, 659.25, 0.82, 0.25),  # E5
        (0.138, 783.99, 0.86, 0.28),  # G5
        (0.215, 1174.66, 0.56, 0.34), # D6 delicate shimmer
    ]

    # Soft thumb-pluck noise bed
    pluck_src = biquad_bandpass([rng.uniform(-1.0, 1.0) for _ in range(n)], 1800.0, q=1.5)

    for start_s, freq, amp, decay_s in notes:
        start_idx = int(start_s * SAMPLE_RATE)
        for i in range(start_idx, n):
            t = (i - start_idx) / SAMPLE_RATE
            atk = 0.5 * (1.0 - math.cos(math.pi * min(1.0, t / 0.007)))
            env1 = atk * math.exp(-t / decay_s)
            env2 = atk * math.exp(-t / (decay_s * 0.42))
            env3 = atk * math.exp(-t / (decay_s * 0.16))
            env_tine = atk * math.exp(-t / 0.022)
            env_pluck = math.exp(-t / 0.004)

            val = (
                1.00 * env1 * math.sin(TWO_PI * freq * t)
                + 0.22 * env2 * math.sin(TWO_PI * (freq * 2.0) * t + 0.15)
                + 0.08 * env3 * math.sin(TWO_PI * (freq * 3.0) * t)
                + 0.06 * env_tine * math.sin(TWO_PI * (freq * 2.756) * t)  # kalimba tine shimmer
                + 0.04 * env_pluck * pluck_src[i]
            )
            buf[i] += amp * val

    buf = add_warm_room(buf, wet=0.26, damping_hz=3600.0)
    buf = biquad_lowpass(buf, 5800.0, q=0.707)
    buf = remove_dc(buf)
    buf = apply_fade(buf, 0.004, 0.095)
    buf = soft_clip(buf, 1.08)
    return normalize_peak(buf, -3.0)


# ---------------------------------------------------------------------------
# 3. ritual_start.wav (~1.40s)
# ---------------------------------------------------------------------------


def synth_ritual_start() -> List[float]:
    """Resonant Tibetan singing bowl warm shimmer swell."""
    duration = 1.40
    n = int(duration * SAMPLE_RATE)
    buf = [0.0] * n

    f0 = 261.63  # C4 warm singing bowl core
    # (freq_hz, amp, beat_hz, decay_s, swell_delay_s)
    partials = [
        (f0 * 0.50, 0.34, 0.45, 0.85, 0.02),   # warm sub-body C3
        (f0 * 1.00, 1.00, 0.85, 0.78, 0.00),   # fundamental C4
        (f0 * 1.50, 0.20, 1.10, 0.62, 0.06),   # warm fifth harmonic
        (f0 * 2.756, 0.36, 1.65, 0.52, 0.03),  # authentic singing bowl overtone
        (f0 * 5.404, 0.09, 2.30, 0.28, 0.05),  # airy metallic halo
    ]

    for i in range(n):
        t = i / SAMPLE_RATE
        # Velvety rim-swell envelope (blooms warmly over ~260ms, then breathes out)
        swell = math.sin(math.pi * 0.5 * min(1.0, t / 0.26)) ** 2
        master_tail = math.exp(-max(0.0, t - 0.22) / 0.58)
        sample = 0.0
        for freq, amp, beat_hz, decay_s, delay_s in partials:
            tp = max(0.0, t - delay_s)
            p_env = swell * math.exp(-tp / decay_s)
            # Paired slightly detuned modes create natural acoustic shimmer beating
            mode = 0.58 * math.sin(TWO_PI * freq * t) + 0.42 * math.sin(
                TWO_PI * (freq + beat_hz) * t + 0.4
            )
            sample += amp * p_env * mode
        buf[i] = sample * (0.45 + 0.55 * master_tail)

    buf = add_warm_room(buf, wet=0.22, damping_hz=3000.0)
    buf = biquad_lowpass(buf, 4800.0, q=0.707)
    buf = remove_dc(buf)
    buf = apply_fade(buf, 0.035, 0.24)
    buf = soft_clip(buf, 1.05)
    return normalize_peak(buf, -3.5)


# ---------------------------------------------------------------------------
# 4. step_transition.wav (~0.55s)
# ---------------------------------------------------------------------------


def synth_step_transition() -> List[float]:
    """Serene water-droplet + breathy glass wind-chime soft glide."""
    rng = random.Random(404)
    duration = 0.55
    n = int(duration * SAMPLE_RATE)
    buf = [0.0] * n

    # Soft breathy air whisper around 1600 Hz
    pink = generate_pink_noise(n, rng)
    air_whisper = biquad_bandpass(pink, 1650.0, q=2.2)

    # Layer 1: Minnaert water-droplet upward pitch glide (610 Hz -> 945 Hz)
    drop_phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        f_drop = 610.0 + 335.0 * (1.0 - math.exp(-t / 0.042))
        drop_phase += TWO_PI * f_drop / SAMPLE_RATE
        atk = 0.5 * (1.0 - math.cos(math.pi * min(1.0, t / 0.005)))
        env_drop = atk * math.exp(-t / 0.055)
        buf[i] += 0.85 * env_drop * math.sin(drop_phase)

        # Gentle breathy whoosh behind the transition
        air_env = math.sin(math.pi * min(1.0, t / 0.24)) ** 2 * math.exp(-t / 0.16)
        buf[i] += 0.22 * air_env * air_whisper[i]

    # Layer 2: Soft glass wind-chime harmonic answer (A5 -> E6)
    chimes = [
        (0.055, 880.00, 0.58, 0.24),   # A5
        (0.135, 1318.51, 0.40, 0.25),  # E6
    ]
    for start_s, freq, amp, decay_s in chimes:
        start_idx = int(start_s * SAMPLE_RATE)
        for i in range(start_idx, n):
            t = (i - start_idx) / SAMPLE_RATE
            atk = 0.5 * (1.0 - math.cos(math.pi * min(1.0, t / 0.012)))
            env = atk * math.exp(-t / decay_s)
            shimmer = 0.72 * math.sin(TWO_PI * freq * t) + 0.28 * math.sin(
                TWO_PI * (freq + 1.4) * t + 0.6
            )
            overtone = 0.12 * math.exp(-t / 0.05) * math.sin(TWO_PI * (freq * 2.0) * t)
            buf[i] += amp * env * (shimmer + overtone)

    buf = add_warm_room(buf, wet=0.28, damping_hz=3800.0)
    buf = biquad_lowpass(buf, 5400.0, q=0.707)
    buf = remove_dc(buf)
    buf = apply_fade(buf, 0.004, 0.10)
    buf = soft_clip(buf, 1.05)
    return normalize_peak(buf, -3.8)


# ---------------------------------------------------------------------------
# 5. ritual_complete.wav (~2.10s)
# ---------------------------------------------------------------------------


def synth_ritual_complete() -> List[float]:
    """Lush peaceful harp/celesta bloom arpeggio (C4-E4-G4-B4-D5-G5 + sunlit crown)."""
    duration = 2.10
    n = int(duration * SAMPLE_RATE)
    buf = [0.0] * n

    # Expressive gentle rubato harp arpeggio
    arp_notes = [
        # (start_s, freq_hz, amp, decay_s, celesta_blend)
        (0.000, 261.63, 0.68, 1.05, 0.04),  # C4
        (0.110, 329.63, 0.66, 1.00, 0.06),  # E4
        (0.220, 392.00, 0.70, 0.96, 0.08),  # G4
        (0.340, 493.88, 0.72, 0.92, 0.12),  # B4
        (0.470, 587.33, 0.74, 0.88, 0.16),  # D5
        (0.615, 783.99, 0.72, 0.86, 0.22),  # G5
        (0.775, 987.77, 0.42, 0.76, 0.26),  # B5 sunlit bloom crown
    ]

    for start_s, freq, amp, decay_s, cel_blend in arp_notes:
        start_idx = int(start_s * SAMPLE_RATE)
        for i in range(start_idx, n):
            t = (i - start_idx) / SAMPLE_RATE
            atk = 0.5 * (1.0 - math.cos(math.pi * min(1.0, t / 0.011)))

            # Warm acoustic harp string harmonics (higher partials damp faster)
            h1 = math.exp(-t / decay_s) * math.sin(TWO_PI * freq * t)
            h2 = 0.30 * math.exp(-t / (decay_s * 0.55)) * math.sin(TWO_PI * (freq * 2.0) * t + 0.2)
            h3 = 0.11 * math.exp(-t / (decay_s * 0.30)) * math.sin(TWO_PI * (freq * 3.0) * t + 0.5)
            h4 = 0.04 * math.exp(-t / (decay_s * 0.16)) * math.sin(TWO_PI * (freq * 4.0) * t)
            harp = h1 + h2 + h3 + h4

            # Delicate celesta octave bell shimmer
            cel = (
                math.exp(-t / (decay_s * 0.65)) * math.sin(TWO_PI * (freq * 2.0) * t)
                + 0.18 * math.exp(-t / 0.12) * math.sin(TWO_PI * (freq * 4.0) * t)
            )

            buf[i] += amp * atk * ((1.0 - cel_blend) * harp + cel_blend * cel)

    # Subtle sympathetic warm C3 bass halo underneath the chord bloom
    for i in range(n):
        t = i / SAMPLE_RATE
        halo_env = (
            math.sin(math.pi * 0.5 * min(1.0, t / 0.35)) ** 2
            * math.exp(-max(0.0, t - 0.35) / 0.95)
        )
        buf[i] += 0.24 * halo_env * math.sin(TWO_PI * 130.81 * t)

    buf = add_warm_room(buf, wet=0.32, damping_hz=3400.0)
    buf = biquad_lowpass(buf, 5600.0, q=0.707)
    buf = soft_clip(buf, 1.08)
    buf = remove_dc(buf)
    buf = apply_fade(buf, 0.008, 0.32)
    return normalize_peak(buf, -2.8)


# ---------------------------------------------------------------------------
# 6. ambient_morning.wav (6.00s seamless loop)
# ---------------------------------------------------------------------------


def synth_ambient_morning() -> List[float]:
    """Seamless 6.0s loop: sunlit warm major pad + gentle morning breeze."""
    rng = random.Random(606)
    duration = 6.0
    n = int(duration * SAMPLE_RATE)
    xfade = int(1.5 * SAMPLE_RATE)

    # Phase-locked major-9th sunlit pad (C3, G3, D4, E4, B4 shimmer)
    voices = [
        # (nominal_hz, amp, lfo_cycles, lfo_phase, lfo_depth, init_phase)
        (130.81, 0.36, 1, 0.00, 0.18, 0.00),
        (196.00, 0.30, 1, 1.57, 0.22, 1.10),
        (293.66, 0.20, 2, 0.80, 0.26, 2.35),
        (329.63, 0.22, 1, 3.14, 0.24, 3.90),
        (493.88, 0.08, 2, 2.20, 0.38, 5.15),
        (659.25, 0.04, 3, 0.40, 0.45, 0.75),
    ]
    locked = [
        (quantize_loop_freq(f, duration), a, lc, lp, ld, ip)
        for (f, a, lc, lp, ld, ip) in voices
    ]

    pad = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        s = 0.0
        for f, a, lc, lp, ld, ip in locked:
            lfo = 1.0 - ld * 0.5 * (1.0 - math.cos(TWO_PI * (lc / duration) * t + lp))
            # Soft warm fundamental + tiny second harmonic
            s += a * lfo * (
                0.88 * math.sin(TWO_PI * f * t + ip)
                + 0.12 * math.sin(TWO_PI * (2.0 * f) * t + ip * 1.5 + 0.3)
            )
        pad[i] = s

    # Gentle sunlit morning breeze (filtered pink noise with seamless crossfade)
    pink = generate_pink_noise(n + xfade + 512, rng)
    breeze_raw = biquad_lowpass(biquad_bandpass(pink, 520.0, q=0.65), 1150.0, q=0.707)
    breeze_loop = seamless_noise_loop(breeze_raw[256:], n, xfade)

    # Subtle slow breeze gust modulation (exact 1-cycle over 6s)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        gust = 0.72 + 0.28 * math.sin(TWO_PI * (1.0 / duration) * t - 0.5)
        out[i] = 0.68 * pad[i] + 0.42 * gust * breeze_loop[i]

    out = remove_dc(out, periodic=True)
    out = soft_clip(out, 1.02)
    return normalize_peak(out, -12.5)


# ---------------------------------------------------------------------------
# 7. ambient_afternoon.wav (6.00s seamless loop)
# ---------------------------------------------------------------------------


def synth_ambient_afternoon() -> List[float]:
    """Seamless 6.0s loop: calm eucalyptus breeze + distant crystalline harmonic wash."""
    rng = random.Random(707)
    duration = 6.0
    n = int(duration * SAMPLE_RATE)
    xfade = int(1.5 * SAMPLE_RATE)

    # Sunlit open Fmaj9/Lydian airy wash (F3, C4, G4, A4 + crystalline C5/E5 shimmer)
    voices = [
        (174.61, 0.32, 1, 0.40, 0.20, 0.30),
        (261.63, 0.26, 1, 2.10, 0.24, 1.75),
        (392.00, 0.16, 2, 0.90, 0.32, 3.10),
        (440.00, 0.14, 1, 4.10, 0.28, 4.55),
        (523.25, 0.08, 2, 2.80, 0.46, 5.60),
        (783.99, 0.045, 3, 1.20, 0.55, 1.05),
    ]
    locked = [
        (quantize_loop_freq(f, duration), a, lc, lp, ld, ip)
        for (f, a, lc, lp, ld, ip) in voices
    ]

    wash = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        s = 0.0
        for f, a, lc, lp, ld, ip in locked:
            lfo = 1.0 - ld * 0.5 * (1.0 - math.cos(TWO_PI * (lc / duration) * t + lp))
            s += a * lfo * math.sin(TWO_PI * f * t + ip)
        wash[i] = s

    # Silky eucalyptus leaf breeze (dual-band soft filtered pink noise)
    pink = generate_pink_noise(n + xfade + 512, rng)
    low_breeze = biquad_lowpass(pink, 620.0, q=0.707)
    leaf_shimmer = biquad_bandpass(pink, 1180.0, q=1.1)
    combined_noise = [0.78 * low_breeze[i] + 0.28 * leaf_shimmer[i] for i in range(len(pink))]
    breeze_loop = seamless_noise_loop(combined_noise[256:], n, xfade)

    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        sway = 0.70 + 0.30 * math.sin(TWO_PI * (1.0 / duration) * t + 0.7)
        out[i] = 0.62 * wash[i] + 0.46 * sway * breeze_loop[i]

    out = remove_dc(out, periodic=True)
    out = soft_clip(out, 1.02)
    return normalize_peak(out, -12.5)


# ---------------------------------------------------------------------------
# 8. ambient_evening.wav (6.00s seamless loop)
# ---------------------------------------------------------------------------


def synth_ambient_evening() -> List[float]:
    """Seamless 6.0s loop: deep cozy velvet twilight warm fifth drone + hearth/rain hush."""
    rng = random.Random(808)
    duration = 6.0
    n = int(duration * SAMPLE_RATE)
    xfade = int(1.5 * SAMPLE_RATE)

    # Deep cozy twilight open-fifth/add9 drone (A2, E3, B3, soft C#4 warmth)
    voices = [
        (110.00, 0.44, 1, 0.00, 0.16, 0.20),  # A2 warm anchor
        (164.81, 0.34, 1, 1.90, 0.20, 1.85),  # E3 velvet fifth
        (220.00, 0.18, 2, 0.60, 0.24, 3.40),  # A3 gentle octave
        (246.94, 0.11, 1, 3.60, 0.32, 4.70),  # B3 twilight suspension
        (277.18, 0.06, 2, 2.40, 0.40, 5.90),  # C#4 candlelight warmth
    ]
    locked = [
        (quantize_loop_freq(f, duration), a, lc, lp, ld, ip)
        for (f, a, lc, lp, ld, ip) in voices
    ]

    drone = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        s = 0.0
        for f, a, lc, lp, ld, ip in locked:
            lfo = 1.0 - ld * 0.5 * (1.0 - math.cos(TWO_PI * (lc / duration) * t + lp))
            s += a * lfo * math.sin(TWO_PI * f * t + ip)
        drone[i] = s

    # Cozy hearth / soft evening rain hush (warm brown + filtered pink)
    brown = generate_brown_noise(n + xfade + 512, rng)
    pink = generate_pink_noise(n + xfade + 512, rng)
    hearth = biquad_lowpass(brown, 340.0, q=0.707)
    rain_hush = biquad_lowpass(biquad_bandpass(pink, 680.0, q=0.7), 920.0, q=0.707)
    hush_combined = [0.76 * hearth[i] + 0.24 * rain_hush[i] for i in range(len(brown))]
    hush_loop = seamless_noise_loop(hush_combined[256:], n, xfade)

    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        breath = 0.80 + 0.20 * math.cos(TWO_PI * (1.0 / duration) * t)
        out[i] = 0.64 * drone[i] + 0.44 * breath * hush_loop[i]

    out = remove_dc(out, periodic=True)
    out = soft_clip(out, 1.02)
    return normalize_peak(out, -12.0)


# ---------------------------------------------------------------------------
# WAV writer & verification
# ---------------------------------------------------------------------------


def write_wav_mono_16bit(path: Path, samples: Sequence[float]) -> Tuple[int, float, float, float]:
    """Write 22050 Hz mono 16-bit PCM WAV and return (bytes, peak_db, rms_db, seam_diff)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = array.array("h")
    peak = 0.0
    sq_sum = 0.0

    for x in samples:
        clamped = max(-0.9999, min(0.9999, x))
        ax = abs(clamped)
        if ax > peak:
            peak = ax
        sq_sum += clamped * clamped
        pcm.append(int(round(clamped * 32767.0)))

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())

    size_bytes = os.path.getsize(path)
    rms = math.sqrt(sq_sum / max(1, len(samples)))
    peak_db = 20.0 * math.log10(max(1e-9, peak))
    rms_db = 20.0 * math.log10(max(1e-9, rms))
    # Second-order seam kink: compares the wrap step (x[0] - x[-1]) against the local slope (x[-1] - x[-2])
    if len(samples) > 3:
        wrap_step = samples[0] - samples[-1]
        prev_step = samples[-1] - samples[-2]
        seam_kink = abs(wrap_step - prev_step)
    else:
        seam_kink = 0.0
    return size_bytes, peak_db, rms_db, seam_kink


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    catalog = [
        ("tap_wood.wav", synth_tap_wood, False),
        ("habit_complete.wav", synth_habit_complete, False),
        ("ritual_start.wav", synth_ritual_start, False),
        ("step_transition.wav", synth_step_transition, False),
        ("ritual_complete.wav", synth_ritual_complete, False),
        ("ambient_morning.wav", synth_ambient_morning, True),
        ("ambient_afternoon.wav", synth_ambient_afternoon, True),
        ("ambient_evening.wav", synth_ambient_evening, True),
    ]

    print(f"Generating Solstice sound library in {OUTPUT_DIR} ({SAMPLE_RATE} Hz, 16-bit mono PCM)\n")
    print(f"{'Filename':<24} {'Dur(s)':>7} {'Size(KB)':>9} {'Peak(dB)':>9} {'RMS(dB)':>8} {'Seam':>9}")
    print("-" * 72)

    for filename, synth_fn, is_loop in catalog:
        samples = synth_fn()
        out_path = OUTPUT_DIR / filename
        size_b, peak_db, rms_db, seam = write_wav_mono_16bit(out_path, samples)
        dur = len(samples) / SAMPLE_RATE
        seam_str = f"{seam:.5f}" if is_loop else "fade-0"
        print(
            f"{filename:<24} {dur:7.3f} {size_b / 1024:9.1f} {peak_db:9.2f} {rms_db:8.2f} {seam_str:>9}"
        )
        assert peak_db <= -1.0, f"{filename} exceeded safe peak headroom: {peak_db:.2f} dB"
        if is_loop:
            assert seam < 0.015, f"{filename} loop seam discontinuity too high: {seam:.5f}"

    print("\nAll 8 audio assets synthesized and verified clip-free.")


if __name__ == "__main__":
    main()
