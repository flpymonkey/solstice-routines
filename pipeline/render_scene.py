#!/usr/bin/env python3
"""Solstice 2.5D Living Painterly Animation Renderer.

Fast, deterministic vectorized NumPy + Pillow + FFmpeg 2.5D shader renderer
implementing `painterly-shader-recipes`, `classical-oil-craft`, and
`reels-motion-reviewer` invariants:

  - Resolution & Loop: 540x960 @ 24 fps, 192 frames (8.0s exact closed-circle loop)
  - 2.5D Depth Parallax + Breathing Zoom (overscanned 1.045x+, zero border tears)
  - 2-Octave Periodic Water / Glass Caustics + Specular Shimmer (G > 0.03)
  - Chiaroscuro Point Relighting & Optical Halation (B mask + lightPos + harmonic flicker)
  - 7 Organic Particle Systems (dust, pollen, mist, steam, fireflies, rain, ripple)
    with deterministic seeds and smooth bell fade `sin(pi * life) ** 1.35`
  - Stationary Belgian Linen Canvas Weave (~2.2% amplitude)
  - Direct rawvideo -> FFmpeg H.264 (+faststart, yuv420p, CRF 27) + WebP poster + 4 audit stills
"""

from __future__ import annotations

import argparse
import hashlib
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageFilter

# Ensure sibling imports work whether executed from repo root or pipeline/
PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from bake_aux_maps import (  # noqa: E402
    AUX_MAPS_DIR,
    DEFAULT_SCENES_JSON,
    PLATES_DIR,
    PROJECT_ROOT,
    bake_scene_aux,
    load_fitted_plate,
    load_scenes_config,
    normalize_rgb_color,
    resolve_brand_paths,
    resolve_plate_path,
)

ASSETS_SCENES_DIR = PROJECT_ROOT / "assets" / "scenes"
STILLS_DIR = PIPELINE_DIR / "stills"


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _deterministic_rng(key: str, salt: str = "solstice-2.5d") -> np.random.Generator:
    digest = hashlib.sha256(f"{salt}:{key}".encode("utf-8")).digest()
    seed = int.from_bytes(digest[:8], "little")
    return np.random.default_rng(seed)


def _build_belgian_linen_weave(width: int, height: int, strength: float = 0.012) -> np.ndarray:
    """Stationary fine Belgian linen woven canvas micro-texture centered at 0.0.

    Uses smooth woven warp/weft threads with subtle organic slub variation (no
    single-pixel random salt-and-pepper noise that fights H.264 inter-frame prediction).
    """
    xs = np.arange(width, dtype=np.float32)[None, :]
    ys = np.arange(height, dtype=np.float32)[:, None]

    # Warp (vertical) and weft (horizontal) fine threads (~3.1px pitch) with subtle slub variation
    warp = np.sin(xs * (2.0 * np.pi / 3.1)) * (0.80 + 0.20 * np.sin(ys * 0.08 + xs * 0.025))
    weft = np.sin(ys * (2.0 * np.pi / 3.3)) * (0.80 + 0.20 * np.cos(xs * 0.07 - ys * 0.02))
    weave = (0.50 * (warp + weft) + 0.22 * (warp * weft)) * strength
    return weave[:, :, None].astype(np.float32)


def _bilinear_sample(img: np.ndarray, su: np.ndarray, sv: np.ndarray) -> np.ndarray:
    """Vectorized float32 bilinear UV sampler (zero scipy required)."""
    h, w, _ = img.shape
    fx = np.clip(su, 0.002, 0.998) * (w - 1)
    fy = np.clip(sv, 0.002, 0.998) * (h - 1)

    x0 = np.floor(fx).astype(np.int32)
    y0 = np.floor(fy).astype(np.int32)
    x1 = np.minimum(x0 + 1, w - 1)
    y1 = np.minimum(y0 + 1, h - 1)

    wx = (fx - x0)[:, :, None]
    wy = (fy - y0)[:, :, None]

    c00 = img[y0, x0]
    c10 = img[y0, x1]
    c01 = img[y1, x0]
    c11 = img[y1, x1]

    top = c00 + (c10 - c00) * wx
    bot = c01 + (c11 - c01) * wx
    return top + (bot - top) * wy


def _stamp_radial_patch(
    buf: np.ndarray,
    cx: float,
    cy: float,
    radius: float,
    alpha: float,
    softness: float = 2.2,
    core_boost: float = 0.0,
) -> None:
    """Stamp a soft radial Gaussian/bokeh spot into a single-channel float32 buffer."""
    if alpha <= 1e-4 or radius < 0.5:
        return
    h, w = buf.shape
    pad = int(np.ceil(radius * 2.2))
    x0 = max(0, int(np.floor(cx)) - pad)
    x1 = min(w, int(np.ceil(cx)) + pad + 1)
    y0 = max(0, int(np.floor(cy)) - pad)
    y1 = min(h, int(np.ceil(cy)) + pad + 1)
    if x0 >= x1 or y0 >= y1:
        return

    xs = np.arange(x0, x1, dtype=np.float32)[None, :] - cx
    ys = np.arange(y0, y1, dtype=np.float32)[:, None] - cy
    r2 = (xs * xs + ys * ys) / max(radius * radius, 0.25)

    spot = np.exp(-r2 * softness)
    if core_boost > 0.0:
        spot = spot + core_boost * np.exp(-r2 * (softness * 4.5))

    buf[y0:y1, x0:x1] += spot * alpha


def _stamp_rain_streak(
    buf: np.ndarray,
    x_head: float,
    y_head: float,
    dx: float,
    dy: float,
    half_width: float,
    alpha: float,
) -> None:
    """Stamp a delicate anti-aliased angled rain streak with tapered head/tail."""
    if alpha <= 1e-4:
        return
    h, w = buf.shape
    x_tail = x_head - dx
    y_tail = y_head - dy

    pad = int(np.ceil(half_width + 2.0))
    x0 = max(0, int(np.floor(min(x_head, x_tail))) - pad)
    x1 = min(w, int(np.ceil(max(x_head, x_tail))) + pad + 1)
    y0 = max(0, int(np.floor(min(y_head, y_tail))) - pad)
    y1 = min(h, int(np.ceil(max(y_head, y_tail))) + pad + 1)
    if x0 >= x1 or y0 >= y1:
        return

    xs = np.arange(x0, x1, dtype=np.float32)[None, :] - x_tail
    ys = np.arange(y0, y1, dtype=np.float32)[:, None] - y_tail
    seg_len2 = max(dx * dx + dy * dy, 1.0)
    t = np.clip((xs * dx + ys * dy) / seg_len2, 0.0, 1.0)
    px = xs - t * dx
    py = ys - t * dy
    dist2 = px * px + py * py

    # Taper gently at tail (t=0) and brighten subtly near falling tip (t~0.8)
    taper = np.sin(np.pi * t) * (0.45 + 0.55 * t)
    streak = np.exp(-dist2 / max(half_width * half_width, 0.35)) * taper
    buf[y0:y1, x0:x1] += streak * alpha


def _stamp_ripple_ring(
    buf: np.ndarray,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    thickness: float,
    alpha: float,
) -> None:
    """Stamp a foreshortened concentric water ripple ring with subtle secondary wave."""
    if alpha <= 1e-4 or rx < 1.5 or ry < 0.8:
        return
    h, w = buf.shape
    pad_x = int(np.ceil(rx + thickness * 3.0 + 2.0))
    pad_y = int(np.ceil(ry + thickness * 3.0 + 2.0))
    x0 = max(0, int(np.floor(cx)) - pad_x)
    x1 = min(w, int(np.ceil(cx)) + pad_x + 1)
    y0 = max(0, int(np.floor(cy)) - pad_y)
    y1 = min(h, int(np.ceil(cy)) + pad_y + 1)
    if x0 >= x1 or y0 >= y1:
        return

    xs = (np.arange(x0, x1, dtype=np.float32)[None, :] - cx) / rx
    ys = (np.arange(y0, y1, dtype=np.float32)[:, None] - cy) / ry
    ell_r = np.sqrt(xs * xs + ys * ys)

    # Convert radial distance to pixel-equivalent width along outer ellipse
    inv_t = rx / max(thickness, 0.8)
    ring1 = np.exp(-((ell_r - 1.0) * inv_t) ** 2)
    ring2 = 0.45 * np.exp(-((ell_r - 0.68) * inv_t * 1.15) ** 2)
    buf[y0:y1, x0:x1] += (ring1 + ring2) * alpha


class ParticleLayer:
    """Deterministic, zero-teleport closed-loop organic atmospheric particle layer."""

    def __init__(
        self,
        key: str,
        cfg: dict[str, Any],
        width: int,
        height: int,
        breeze_dir: float,
        light_pos: tuple[float, float],
        water_y_range: tuple[float, float],
        layer_index: int = 0,
    ) -> None:
        self.ptype = str(cfg.get("type", "dust")).lower().strip()
        self.count = max(0, int(cfg.get("count", 24)))
        self.color = normalize_rgb_color(cfg.get("color"), (1.0, 0.94, 0.82))
        self.speed = float(cfg.get("speed", 1.0))
        self.opacity = float(np.clip(cfg.get("opacity", 0.35), 0.0, 1.0))
        self.width = width
        self.height = height
        self.breeze_dir = 1.0 if breeze_dir >= 0 else -1.0
        self.light_pos = light_pos
        self.water_y_range = water_y_range

        rng = _deterministic_rng(key, salt=f"particles-{self.ptype}-{layer_index}")
        n = self.count

        self.phase0 = rng.uniform(0.0, 1.0, size=n).astype(np.float32)
        self.phi = rng.uniform(0.0, 2.0 * np.pi, size=n).astype(np.float32)
        self.phi2 = rng.uniform(0.0, 2.0 * np.pi, size=n).astype(np.float32)

        # Strict integer cycles per 8s loop so frame N-1 wraps cleanly into frame 0!
        if self.ptype == "rain":
            base_cycles = max(2, int(round(3.0 * max(self.speed, 0.5))))
            self.cycles = rng.integers(base_cycles, base_cycles + 2, size=n)
        elif self.ptype in ("mist", "steam"):
            self.cycles = np.ones(n, dtype=np.int32)
        elif self.ptype == "ripple":
            base_cycles = max(1, int(round(max(self.speed, 0.6))))
            self.cycles = rng.integers(base_cycles, base_cycles + 2, size=n)
        else:
            base_cycles = max(1, int(round(max(self.speed, 0.7))))
            self.cycles = rng.integers(1, max(2, base_cycles + 1), size=n)

        # Per-type spatial distribution (respecting calm center typography corridor where fitting)
        if self.ptype in ("dust", "pollen"):
            self.x0 = rng.uniform(0.06, 0.94, size=n).astype(np.float32) * width
            self.y0 = rng.uniform(0.08, 0.88, size=n).astype(np.float32) * height
            self.radius = rng.uniform(1.6, 4.0, size=n).astype(np.float32)
            self.drift_x = rng.uniform(28.0, 74.0, size=n).astype(np.float32) * max(self.speed, 0.4)
            self.drift_y = rng.uniform(-28.0, 24.0, size=n).astype(np.float32) * max(self.speed, 0.4)
            self.sway = rng.uniform(6.0, 18.0, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.45, 1.0, size=n).astype(np.float32)

        elif self.ptype == "mist":
            self.x0 = rng.uniform(0.02, 0.98, size=n).astype(np.float32) * width
            # Mist hugs valley / horizon atmospheric layers without obscuring upper sky
            self.y0 = rng.uniform(0.56, 0.90, size=n).astype(np.float32) * height
            self.radius = rng.uniform(44.0, 92.0, size=n).astype(np.float32)
            self.drift_x = rng.uniform(48.0, 105.0, size=n).astype(np.float32) * max(self.speed * 3.0, 0.45)
            self.drift_y = rng.uniform(-16.0, -4.0, size=n).astype(np.float32)
            self.sway = rng.uniform(5.0, 14.0, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.30, 0.72, size=n).astype(np.float32)

        elif self.ptype == "steam":
            # Gentle rising curls anchored over the vessel rim (configurable via anchorX/anchorY)
            ax = float(np.clip(cfg.get("anchorX", 0.54), 0.12, 0.88))
            ay = float(np.clip(cfg.get("anchorY", 0.73), 0.35, 0.90))
            self.x0 = np.clip(rng.normal(ax, 0.065, size=n), max(0.08, ax - 0.16), min(0.92, ax + 0.16)).astype(np.float32) * width
            self.y0 = rng.uniform(max(0.25, ay - 0.06), min(0.94, ay + 0.06), size=n).astype(np.float32) * height
            self.radius = rng.uniform(14.0, 28.0, size=n).astype(np.float32)
            self.rise_y = rng.uniform(105.0, 195.0, size=n).astype(np.float32) * max(self.speed * 2.5, 0.55)
            self.drift_x = rng.uniform(18.0, 44.0, size=n).astype(np.float32)
            self.sway = rng.uniform(10.0, 22.0, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.35, 0.80, size=n).astype(np.float32)

        elif self.ptype == "fireflies":
            self.x0 = rng.uniform(0.08, 0.92, size=n).astype(np.float32) * width
            # Favor lower coastal foliage / harbor twilight band so center typography stays serene
            self.y0 = rng.uniform(0.56, 0.93, size=n).astype(np.float32) * height
            self.radius = rng.uniform(3.2, 6.8, size=n).astype(np.float32)
            self.ax = rng.uniform(12.0, 34.0, size=n).astype(np.float32)
            self.ay = rng.uniform(10.0, 26.0, size=n).astype(np.float32)
            self.pulse_k = rng.integers(1, 3, size=n)
            self.alpha_scale = rng.uniform(0.55, 1.0, size=n).astype(np.float32)

        elif self.ptype == "rain":
            self.x0 = rng.uniform(-0.05, 1.05, size=n).astype(np.float32) * width
            self.y0 = rng.uniform(-0.05, 0.72, size=n).astype(np.float32) * height
            self.length = rng.uniform(22.0, 44.0, size=n).astype(np.float32)
            self.half_width = rng.uniform(0.65, 1.15, size=n).astype(np.float32)
            self.fall_y = rng.uniform(260.0, 460.0, size=n).astype(np.float32) * max(self.speed, 0.6)
            self.slant = rng.uniform(0.10, 0.17, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.35, 0.85, size=n).astype(np.float32)

        elif self.ptype == "ripple":
            wy0, wy1 = water_y_range
            lo = float(np.clip(wy0 + 0.02, 0.50, 0.86))
            hi = float(np.clip(wy1 - 0.02, lo + 0.03, 0.94))
            self.x0 = rng.uniform(0.24, 0.76, size=n).astype(np.float32) * width
            self.y0 = rng.uniform(lo, hi, size=n).astype(np.float32) * height
            self.max_rx = rng.uniform(24.0, 46.0, size=n).astype(np.float32)
            self.thickness = rng.uniform(2.5, 3.5, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.45, 0.90, size=n).astype(np.float32)

        else:
            # Graceful fallback to gentle sunlit dust motes for any custom type
            self.ptype = "dust"
            self.x0 = rng.uniform(0.06, 0.94, size=n).astype(np.float32) * width
            self.y0 = rng.uniform(0.08, 0.88, size=n).astype(np.float32) * height
            self.radius = rng.uniform(1.6, 3.8, size=n).astype(np.float32)
            self.drift_x = rng.uniform(24.0, 64.0, size=n).astype(np.float32)
            self.drift_y = rng.uniform(-20.0, 20.0, size=n).astype(np.float32)
            self.sway = rng.uniform(6.0, 16.0, size=n).astype(np.float32)
            self.alpha_scale = rng.uniform(0.45, 1.0, size=n).astype(np.float32)

    def render_mask(self, progress: float, cycle: float) -> np.ndarray:
        """Render single-channel float32 intensity mask for this frame."""
        buf = np.zeros((self.height, self.width), dtype=np.float32)
        if self.count <= 0 or self.opacity <= 1e-4:
            return buf

        if self.ptype in ("dust", "pollen"):
            life = (self.phase0 + progress * self.cycles) % 1.0
            bell = np.sin(np.pi * life) ** 1.35
            twinkle = (
                0.78 + 0.22 * np.sin(2.0 * cycle + self.phi)
                if self.ptype == "pollen"
                else 0.85 + 0.15 * np.sin(cycle + self.phi)
            )
            xs = self.x0 + self.breeze_dir * (life - 0.5) * self.drift_x + np.sin(cycle + self.phi) * self.sway
            ys = self.y0 + (life - 0.5) * self.drift_y + np.cos(cycle + self.phi2) * (self.sway * 0.6)
            alphas = self.opacity * self.alpha_scale * bell * twinkle
            for i in range(self.count):
                _stamp_radial_patch(buf, float(xs[i]), float(ys[i]), float(self.radius[i]), float(alphas[i]), softness=1.9, core_boost=0.35)

        elif self.ptype == "mist":
            life = (self.phase0 + progress * self.cycles) % 1.0
            bell = np.sin(np.pi * life) ** 1.35
            xs = self.x0 + self.breeze_dir * (life - 0.5) * self.drift_x
            ys = self.y0 + (life - 0.5) * self.drift_y + np.sin(cycle + self.phi) * self.sway
            radii = self.radius * (0.88 + 0.26 * life)
            # Keep individual mist puffs velvety and subtle so overlapping puffs remain painterly
            alphas = self.opacity * 0.28 * self.alpha_scale * bell
            for i in range(self.count):
                _stamp_radial_patch(buf, float(xs[i]), float(ys[i]), float(radii[i]), float(alphas[i]), softness=1.15)

        elif self.ptype == "steam":
            life = (self.phase0 + progress * self.cycles) % 1.0
            bell = np.sin(np.pi * life) ** 1.35
            xs = (
                self.x0
                + self.breeze_dir * life * self.drift_x
                + np.sin(cycle + life * 4.2 + self.phi) * self.sway * (0.35 + 0.65 * life)
            )
            ys = self.y0 - life * self.rise_y
            radii = self.radius * (0.68 + 0.78 * life)
            alphas = self.opacity * 0.34 * self.alpha_scale * bell
            for i in range(self.count):
                _stamp_radial_patch(buf, float(xs[i]), float(ys[i]), float(radii[i]), float(alphas[i]), softness=1.25)

        elif self.ptype == "fireflies":
            # Strictly 2pi-periodic closed-loop Lissajous drift + smooth phased bioluminescent pulse
            xs = self.x0 + self.ax * np.sin(cycle + self.phi) + (self.ax * 0.35) * np.cos(2.0 * cycle + self.phi2)
            ys = self.y0 + self.ay * np.cos(cycle + self.phi2) + (self.ay * 0.30) * np.sin(2.0 * cycle + self.phi)
            pulse = (0.5 - 0.5 * np.cos(cycle * self.pulse_k + self.phi)) ** 1.6
            alphas = self.opacity * self.alpha_scale * (0.12 + 0.88 * pulse)
            for i in range(self.count):
                _stamp_radial_patch(buf, float(xs[i]), float(ys[i]), float(self.radius[i]), float(alphas[i]), softness=1.35, core_boost=1.25)

        elif self.ptype == "rain":
            life = (self.phase0 + progress * self.cycles) % 1.0
            bell = np.sin(np.pi * life) ** 1.35
            dy_travel = life * self.fall_y
            dx_travel = self.breeze_dir * self.slant * dy_travel
            x_heads = self.x0 + dx_travel
            y_heads = self.y0 + dy_travel
            streak_dx = self.breeze_dir * self.slant * self.length
            streak_dy = self.length
            alphas = self.opacity * 0.75 * self.alpha_scale * bell
            for i in range(self.count):
                _stamp_rain_streak(
                    buf,
                    float(x_heads[i]),
                    float(y_heads[i]),
                    float(streak_dx[i]),
                    float(streak_dy[i]),
                    float(self.half_width[i]),
                    float(alphas[i]),
                )

        elif self.ptype == "ripple":
            life = (self.phase0 + progress * self.cycles) % 1.0
            bell = np.sin(np.pi * life) ** 1.35
            rxs = 4.5 + life * self.max_rx
            rys = rxs * 0.33
            alphas = self.opacity * 0.72 * self.alpha_scale * bell
            for i in range(self.count):
                _stamp_ripple_ring(
                    buf,
                    float(self.x0[i]),
                    float(self.y0[i]),
                    float(rxs[i]),
                    float(rys[i]),
                    float(self.thickness[i]),
                    float(alphas[i]),
                )

        return np.clip(buf, 0.0, 1.0)


def _normalize_particle_specs(raw_particles: Any) -> list[dict[str, Any]]:
    if not raw_particles:
        return []
    if isinstance(raw_particles, dict):
        return [raw_particles]
    if isinstance(raw_particles, list):
        return [p for p in raw_particles if isinstance(p, dict)]
    return []


def render_single_scene(
    scene: dict[str, Any],
    config: dict[str, Any],
    crf: int = 23,
    plates_dir: Path = PLATES_DIR,
    aux_dir: Path = AUX_MAPS_DIR,
    out_dir: Path = ASSETS_SCENES_DIR,
    stills_root: Path = STILLS_DIR,
) -> dict[str, Any]:
    """Render one complete 2.5D animated scene to MP4 + WebP poster + 4 audit stills."""
    t0 = time.perf_counter()
    key = scene["key"]
    width = int(config["width"])
    height = int(config["height"])
    fps = int(config["fps"])
    frames = int(config["frames"])

    plate_path = resolve_plate_path(key, plates_dir)
    aux_path = aux_dir / f"{key}_aux.png"
    if not aux_path.exists():
        aux_path = bake_scene_aux(scene, width=width, height=height, plates_dir=plates_dir, aux_dir=aux_dir)

    # Load pixel-aligned plate with adaptive optical anti-aliasing to eliminate
    # 1px Lanczos Nyquist ringing on ultra-textured stone/canvas before bilinear parallax
    fitted_img = load_fitted_plate(plate_path, width, height)
    fitted_u8 = np.asarray(fitted_img, dtype=np.int16)
    raw_grad = float(np.abs(fitted_u8[:, 1:] - fitted_u8[:, :-1]).mean())
    aa_radius = 0.75 + max(0.0, raw_grad - 5.4) * 0.48
    aa_radius = float(np.clip(aa_radius, 0.75, 1.38))
    plate_img = fitted_img.filter(ImageFilter.GaussianBlur(radius=aa_radius))
    plate = np.asarray(plate_img, dtype=np.float32) / 255.0

    with Image.open(aux_path) as raw_aux:
        aux_img = raw_aux.convert("RGB")
        if aux_img.size != (width, height):
            aux_img = aux_img.resize((width, height), Image.Resampling.BILINEAR)
        aux = np.asarray(aux_img, dtype=np.float32) / 255.0

    depth = aux[:, :, 0]
    water = aux[:, :, 1]
    glow = aux[:, :, 2]

    # Scene shader parameters (clamped safely per painterly-shader-recipes)
    parallax_amp = float(np.clip(scene.get("parallaxAmp", 0.015), 0.0, 0.020))
    breeze_dir = 1.0 if float(scene.get("breezeDir", 1)) >= 0 else -1.0
    has_water = bool(scene.get("hasWater", False)) and bool(np.any(water > 0.03))
    water_y_range_raw = scene.get("waterYRange", [0.62, 0.92])
    water_y_range = (float(water_y_range_raw[0]), float(water_y_range_raw[1]))

    light_pos_raw = scene.get("lightPos", [0.5, 0.35])
    lx = float(np.clip(light_pos_raw[0], 0.0, 1.0))
    ly = float(np.clip(light_pos_raw[1], 0.0, 1.0))
    light_color = normalize_rgb_color(scene.get("lightColor"), (1.0, 0.86, 0.62))
    light_intensity = float(np.clip(scene.get("lightIntensity", 0.45), 0.0, 1.5))
    light_flicker = float(np.clip(scene.get("lightFlicker", 0.14), 0.0, 0.45))

    # Precompute static spatial grids
    u_grid = np.linspace(0.0, 1.0, width, dtype=np.float32)[None, :]
    v_grid = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    d_rel = (depth - 0.45).astype(np.float32)

    aspect = width / float(height)
    dx_l = (u_grid - lx) * aspect
    dy_l = v_grid - ly
    dist_l = np.sqrt(dx_l * dx_l + dy_l * dy_l)
    light_radial = np.exp(-dist_l * 2.55).astype(np.float32)
    fg_weight = _smoothstep(0.45, 0.92, depth)
    relight_base = (0.24 * glow + 0.13 * light_radial * (0.35 + 0.65 * fg_weight)).astype(np.float32)

    # Water ROI precomputation for fast vectorized caustics
    water_slice = slice(0, 0)
    water_sub = None
    depth_sub = None
    u_water = None
    v_water = None
    spec_col = None
    if has_water:
        water_rows = np.where(np.any(water > 0.03, axis=1))[0]
        if water_rows.size > 0:
            wy_start = int(water_rows[0])
            wy_end = int(water_rows[-1]) + 1
            water_slice = slice(wy_start, wy_end)
            water_sub = water[water_slice, :]
            depth_sub = depth[water_slice, :]
            u_water = u_grid
            v_water = v_grid[water_slice, :]
            # Specular reflection cone spreading subtly below lightPos
            cone_w = 0.13 + 0.22 * np.maximum(0.0, v_water - ly)
            spec_col = np.exp(-((u_water - lx) / cone_w) ** 2).astype(np.float32)
        else:
            has_water = False

    # Stationary Belgian linen canvas weave (clean woven micro-texture)
    linen_weave = _build_belgian_linen_weave(width, height, strength=0.012)

    # Organic particle layers
    particle_layers = [
        ParticleLayer(
            key=key,
            cfg=p_cfg,
            width=width,
            height=height,
            breeze_dir=breeze_dir,
            light_pos=(lx, ly),
            water_y_range=water_y_range,
            layer_index=idx,
        )
        for idx, p_cfg in enumerate(_normalize_particle_specs(scene.get("particles")))
    ]

    # Output destinations
    out_dir.mkdir(parents=True, exist_ok=True)
    scene_stills_dir = stills_root / key
    scene_stills_dir.mkdir(parents=True, exist_ok=True)

    out_mp4 = out_dir / f"{key}.mp4"
    out_webp = out_dir / f"{key}.webp"
    audit_frames = {0, frames // 3, (2 * frames) // 3, frames - 1}

    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{width}x{height}",
        "-r",
        str(fps),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-profile:v",
        "main",
        "-preset",
        "slow",
        "-crf",
        str(crf),
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-movflags",
        "+faststart",
        "-an",
        str(out_mp4),
    ]

    proc = subprocess.Popen(
        ffmpeg_cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    assert proc.stdin is not None

    try:
        for f_idx in range(frames):
            # Strict closed-circle loop phase (frame/frames so frame N-1 steps cleanly into frame 0)
            progress = f_idx / float(frames)
            cycle = progress * 2.0 * np.pi

            # 1. Breathing camera zoom (1.045x overscan guarantees zero edge tearing) + 2.5D parallax
            zoom = 1.045 + 0.012 * (0.5 - 0.5 * np.cos(cycle))
            inv_zoom = 1.0 / zoom
            px = np.sin(cycle) * parallax_amp
            py = (np.cos(cycle) - 1.0) * parallax_amp * 0.42

            u_z = 0.5 + (u_grid - 0.5) * inv_zoom
            v_z = 0.5 + (v_grid - 0.5) * inv_zoom

            su = u_z - d_rel * px
            sv = v_z - d_rel * py

            # 2. Periodic multi-harmonic chiaroscuro flicker (exact integer cycle harmonics)
            flicker = 1.0 + light_flicker * (
                0.55 * np.sin(2.0 * cycle)
                + 0.30 * np.cos(3.0 * cycle + 0.7)
                + 0.15 * np.sin(5.0 * cycle + 1.3)
            )

            # 3. 2-Octave periodic water / glass refraction & caustic shimmer (G > 0.03)
            caustic_glint = None
            if has_water and water_sub is not None and u_water is not None and v_water is not None:
                w1 = np.sin(v_water * 42.0 + 2.0 * cycle + u_water * 5.0 * breeze_dir)
                w2 = np.cos(u_water * 28.0 - 1.0 * cycle * breeze_dir + v_water * 12.0)
                wave = w1 + 0.6 * w2

                atten = water_sub * (1.0 - 0.32 * depth_sub)
                su[water_slice, :] += wave * 0.0022 * atten
                sv[water_slice, :] += (w1 * 0.65 - w2 * 0.45) * 0.0013 * water_sub

                glint = np.clip(w1 * w2, 0.0, 1.0) ** 2.1
                caustic_glint = glint * water_sub * spec_col * (0.14 * light_intensity * flicker)

            # 4. Vectorized bilinear plate sampling
            frame_rgb = _bilinear_sample(plate, su, sv)

            # Add golden/moonlight water caustic highlights
            if caustic_glint is not None:
                frame_rgb[water_slice, :, :] += (
                    (1.0 - frame_rgb[water_slice, :, :])
                    * caustic_glint[:, :, None]
                    * light_color[None, None, :]
                )

            # 5. Organic chiaroscuro relighting & optical warm halation (screen-like oil glaze)
            halation = np.clip(light_intensity * flicker * relight_base, 0.0, 0.55)
            frame_rgb += (1.0 - frame_rgb) * (halation[:, :, None] * light_color[None, None, :])

            # 6. Bespoke organic atmospheric particles (additive/screen blend)
            for p_layer in particle_layers:
                p_mask = p_layer.render_mask(progress, cycle)
                if p_layer.ptype == "ripple":
                    # Strictly mask water ripples to reflective water surface (never dry stonework)
                    p_mask *= np.clip(water * 2.5, 0.0, 1.0)
                if p_layer.ptype in ("mist", "steam"):
                    # Soft translucent watercolor glaze blend
                    alpha_m = p_mask[:, :, None]
                    frame_rgb = frame_rgb * (1.0 - alpha_m * 0.45) + p_layer.color[None, None, :] * (alpha_m * 0.55)
                else:
                    # Luminous screen blend (sunlit motes, fireflies, rain sheen, ripples)
                    frame_rgb += (1.0 - frame_rgb) * (p_mask[:, :, None] * p_layer.color[None, None, :])

            # 7. Stationary Belgian linen canvas weave
            frame_rgb = np.clip(frame_rgb + linen_weave, 0.0, 1.0)
            frame_u8 = np.rint(frame_rgb * 255.0).astype(np.uint8)

            # Pipe frame to ffmpeg
            proc.stdin.write(frame_u8.tobytes())

            # Save WebP poster (frame 0) and 4 audit PNG stills
            if f_idx == 0 or f_idx in audit_frames:
                pil_frame = Image.fromarray(frame_u8, mode="RGB")
                if f_idx == 0:
                    pil_frame.save(out_webp, format="WEBP", quality=84, method=6)
                if f_idx in audit_frames:
                    still_path = scene_stills_dir / f"f{f_idx:03d}.png"
                    pil_frame.save(still_path, format="PNG")

        proc.stdin.close()
        stderr_bytes = proc.stderr.read() if proc.stderr else b""
        ret = proc.wait()
        if ret != 0:
            err_msg = stderr_bytes.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"ffmpeg failed for '{key}' (exit {ret}): {err_msg}")
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait()

    elapsed = time.perf_counter() - t0
    mp4_kb = out_mp4.stat().st_size / 1024.0
    webp_kb = out_webp.stat().st_size / 1024.0

    return {
        "key": key,
        "mp4": str(out_mp4),
        "webp": str(out_webp),
        "mp4_kb": round(mp4_kb, 1),
        "webp_kb": round(webp_kb, 1),
        "elapsed_s": round(elapsed, 2),
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render 2.5D painterly scenes to MP4 & WebP.")
    parser.add_argument(
        "--brand",
        type=str,
        default="",
        help="Optional brand slug (e.g. 'solstice', 'selah').",
    )
    parser.add_argument(
        "--pack",
        type=str,
        default="",
        help="Optional seasonal art pack slug (e.g. 'winter_nordic', 'winter_advent').",
    )
    parser.add_argument(
        "--scenes-json",
        type=Path,
        default=None,
        help="Path to scenes.json manifest (overrides --brand/--pack default).",
    )
    parser.add_argument(
        "--only",
        type=str,
        default="",
        help="Comma-separated list of scene keys to render (default: all).",
    )
    parser.add_argument(
        "--crf",
        type=int,
        default=23,
        help="H.264 CRF quality factor (default: 23).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    paths = resolve_brand_paths(args.brand, pack=args.pack)
    scenes_json = args.scenes_json or paths["scenes_json"]
    config = load_scenes_config(scenes_json)
    selected = {k.strip() for k in args.only.split(",") if k.strip()} or None

    for scene in config["scenes"]:
        key = scene["key"]
        if selected is not None and key not in selected:
            continue
        res = render_single_scene(
            scene,
            config,
            crf=args.crf,
            plates_dir=paths["plates_dir"],
            aux_dir=paths["aux_dir"],
            out_dir=paths["assets_dir"],
            stills_root=paths["stills_dir"],
        )
        print(
            f"[render] {res['key']:<18} | {res['mp4_kb']:>6.1f} KB mp4 | "
            f"{res['webp_kb']:>5.1f} KB webp | {res['elapsed_s']:>5.2f}s"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
