#!/usr/bin/env python3
"""Solstice 2.5D Painterly Pipeline — Auxiliary Map Baker.

Reads `pipeline/scenes.json` and each painted plate in `pipeline/plates/<key>.png`,
center-crops and Lanczos-resizes to the target canvas (`540x960` default), and bakes
a paired RGB Auxiliary Map at `pipeline/aux_maps/<key>_aux.png` matching the
`painterly-shader-recipes` contract:

  - R channel: Smooth 2.5D depth field (0.06 far sky -> 0.38 horizon -> 0.86+ foreground)
               blended with blurred luminance/edge foreground cueing (GaussianBlur r=18).
  - G channel: Smooth cosine-feathered water / reflective glass motion mask over
               `waterYRange` weighted by reflective sheen cues (0 when `hasWater` is false).
  - B channel: Smooth radial chiaroscuro aura around `lightPos` blended with warm
               emissive highlight detection (R > G > B) for candle/sun/moon halation.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Iterable

import numpy as np
from PIL import Image, ImageFilter

PIPELINE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = PIPELINE_DIR.parent
DEFAULT_SCENES_JSON = PIPELINE_DIR / "scenes.json"
PLATES_DIR = PIPELINE_DIR / "plates"
AUX_MAPS_DIR = PIPELINE_DIR / "aux_maps"


def resolve_brand_paths(brand: str | None = None, pack: str | None = None) -> dict[str, Path]:
    """Resolve pipeline & output directories for a brand and optional seasonal art pack."""
    slug = (brand or "").strip().lower()
    pack_slug = (pack or "").strip().lower()

    if pack_slug:
        brand_slug = slug or "solstice"
        pack_pipe = PIPELINE_DIR / "brands" / brand_slug / "packs" / pack_slug
        return {
            "scenes_json": pack_pipe / "scenes.json",
            "plates_dir": pack_pipe / "plates",
            "aux_dir": pack_pipe / "aux_maps",
            "stills_dir": pack_pipe / "stills",
            "assets_dir": PROJECT_ROOT / "brands" / brand_slug / "packs" / pack_slug / "scenes",
            "report_path": pack_pipe / "qa-report.md",
        }

    if not slug or slug == "solstice":
        return {
            "scenes_json": DEFAULT_SCENES_JSON,
            "plates_dir": PLATES_DIR,
            "aux_dir": AUX_MAPS_DIR,
            "stills_dir": PIPELINE_DIR / "stills",
            "assets_dir": PROJECT_ROOT / "assets" / "scenes",
            "report_path": PROJECT_ROOT / "docs" / "scene-qa-report.md",
        }
    brand_pipe = PIPELINE_DIR / "brands" / slug
    return {
        "scenes_json": brand_pipe / "scenes.json",
        "plates_dir": brand_pipe / "plates",
        "aux_dir": brand_pipe / "aux_maps",
        "stills_dir": brand_pipe / "stills",
        "assets_dir": PROJECT_ROOT / "brands" / slug / "scenes",
        "report_path": brand_pipe / "qa-report.md",
    }


def load_scenes_config(scenes_json: Path = DEFAULT_SCENES_JSON) -> dict[str, Any]:
    """Load and normalize top-level defaults from pipeline/scenes.json."""
    if not scenes_json.exists():
        raise FileNotFoundError(f"Scene manifest not found: {scenes_json}")
    with scenes_json.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict) or "scenes" not in data:
        raise ValueError(f"Invalid scenes.json format in {scenes_json}")
    data.setdefault("fps", 24)
    data.setdefault("durationSeconds", 8)
    data.setdefault("frames", int(round(data["fps"] * data["durationSeconds"])))
    data.setdefault("width", 540)
    data.setdefault("height", 960)
    return data


def resolve_plate_path(key: str, plates_dir: Path = PLATES_DIR) -> Path:
    """Locate a scene's painted plate PNG (with .webp/.jpg fallback)."""
    for ext in (".png", ".webp", ".jpg", ".jpeg"):
        candidate = plates_dir / f"{key}{ext}"
        if candidate.exists():
            return candidate
    raise FileNotFoundError(
        f"Plate image not found for scene '{key}' in {plates_dir} (.png/.webp/.jpg)"
    )


def load_fitted_plate(plate_path: Path, width: int, height: int) -> Image.Image:
    """Center-crop plate to exact aspect ratio and resize with Lanczos."""
    with Image.open(plate_path) as raw:
        img = raw.convert("RGB")

    src_w, src_h = img.size
    target_ratio = width / height
    src_ratio = src_w / src_h

    if abs(src_ratio - target_ratio) > 1e-4:
        if src_ratio > target_ratio:
            new_w = int(round(src_h * target_ratio))
            left = (src_w - new_w) // 2
            img = img.crop((left, 0, left + new_w, src_h))
        else:
            new_h = int(round(src_w / target_ratio))
            top = (src_h - new_h) // 2
            img = img.crop((0, top, src_w, top + new_h))

    if img.size != (width, height):
        img = img.resize((width, height), Image.Resampling.LANCZOS)
    return img


def normalize_rgb_color(value: Any, default: tuple[float, float, float]) -> np.ndarray:
    """Accept [r,g,b] in 0..1, 0..255, or '#RRGGBB' hex string -> float32 (3,) in 0..1."""
    if value is None:
        return np.array(default, dtype=np.float32)
    if isinstance(value, str):
        hx = value.strip().lstrip("#")
        if len(hx) == 6:
            return np.array(
                [int(hx[0:2], 16) / 255.0, int(hx[2:4], 16) / 255.0, int(hx[4:6], 16) / 255.0],
                dtype=np.float32,
            )
        return np.array(default, dtype=np.float32)
    arr = np.asarray(value, dtype=np.float32).ravel()
    if arr.size < 3:
        return np.array(default, dtype=np.float32)
    arr = arr[:3]
    if float(arr.max()) > 1.0:
        arr = arr / 255.0
    return np.clip(arr, 0.0, 1.0)


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _gaussian_blur_f32(arr: np.ndarray, radius: float) -> np.ndarray:
    """Fast Pillow GaussianBlur on a float32 [0..1] 2D mask."""
    u8 = np.rint(np.clip(arr, 0.0, 1.0) * 255.0).astype(np.uint8)
    blurred = Image.fromarray(u8, mode="L").filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(blurred, dtype=np.float32) / 255.0


def _compute_depth_channel(rgb: np.ndarray, scene: dict[str, Any]) -> np.ndarray:
    """Build smooth 2.5D depth channel (R): sky ~0.06 -> horizon ~0.38 -> foreground ~0.86+."""
    h, w, _ = rgb.shape
    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Piecewise smooth vertical perspective curve:
    # top sky (0.06) -> upper-mid horizon (~0.38 at v=0.45) -> grounded lower third (~0.86 at v=0.82 -> 0.94 bottom)
    sky_to_horizon = 0.06 + 0.32 * _smoothstep(0.04, 0.46, v)
    horizon_to_fg = 0.48 * _smoothstep(0.42, 0.84, v)
    near_bottom = 0.08 * _smoothstep(0.80, 1.0, v)
    base_depth = np.broadcast_to(sky_to_horizon + horizon_to_fg + near_bottom, (h, w)).copy()

    # Subtle framing depth lift along left/right foreground edges (archways, curtains, overhanging branches)
    edge_prox = np.clip(np.abs(u - 0.5) * 2.0, 0.0, 1.0)
    frame_cue = _smoothstep(0.62, 1.0, edge_prox) * _smoothstep(0.15, 0.85, v) * 0.08

    # Luminance & local contrast foreground cueing (darker/crisper brushwork sits slightly nearer)
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    lum_soft = _gaussian_blur_f32(lum, radius=10.0)
    local_contrast = np.clip(np.abs(lum - lum_soft) * 3.2, 0.0, 1.0)

    # Weight foreground contrast gently so sky clouds don't pop forward while foreground props gain relief
    fg_zone = _smoothstep(0.28, 0.78, v)
    dark_mass = _smoothstep(0.55, 0.12, lum_soft) * fg_zone
    detail_lift = (0.12 * local_contrast * (0.25 + 0.75 * fg_zone)) + (0.08 * dark_mass)

    # If scene has water, keep the water plane receding smoothly instead of popping forward
    if scene.get("hasWater"):
        wy0, wy1 = scene.get("waterYRange", [0.62, 0.92])
        wy0, wy1 = float(wy0), float(wy1)
        water_band = _smoothstep(wy0 - 0.04, wy0 + 0.04, v) * (1.0 - _smoothstep(wy1 - 0.04, wy1 + 0.04, v))
        detail_lift = detail_lift * (1.0 - 0.55 * water_band)

    depth = base_depth + frame_cue + detail_lift
    # Heavy Gaussian blur (r=18) guarantees zero depth-discontinuity halos or edge tears during parallax
    depth = _gaussian_blur_f32(np.clip(depth, 0.04, 0.96), radius=18.0)
    return np.clip(depth, 0.04, 0.96)


def _compute_water_channel(rgb: np.ndarray, scene: dict[str, Any]) -> np.ndarray:
    """Build smooth cosine-feathered water/glass reflection mask (G)."""
    h, w, _ = rgb.shape
    if not scene.get("hasWater", False):
        return np.zeros((h, w), dtype=np.float32)

    wy_range = scene.get("waterYRange", [0.62, 0.92])
    y0 = float(np.clip(wy_range[0], 0.0, 1.0))
    y1 = float(np.clip(wy_range[1], y0 + 0.02, 1.0))

    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]

    # Cosine-feathered top & bottom shoreline transitions
    top_feather = min(0.055, (y1 - y0) * 0.25)
    bot_feather = min(0.040, (y1 - y0) * 0.20)

    t_in = np.clip((v - (y0 - top_feather * 0.4)) / max(top_feather, 1e-4), 0.0, 1.0)
    ramp_in = 0.5 - 0.5 * np.cos(np.pi * t_in)

    t_out = np.clip((v - (y1 - bot_feather * 0.6)) / max(bot_feather, 1e-4), 0.0, 1.0)
    ramp_out = 0.5 + 0.5 * np.cos(np.pi * t_out)

    band = np.broadcast_to(ramp_in * ramp_out, (h, w)).copy()

    # Soft luminance / cool-water / reflective glass cue weighting
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    sat = (max_c - min_c) / np.maximum(max_c, 1e-4)

    cool_sheen = np.clip((b - r * 0.72) * 1.4 + 0.35, 0.0, 1.0)
    reflective_cue = np.clip(0.50 * _smoothstep(0.08, 0.58, lum) + 0.30 * cool_sheen + 0.20 * (1.0 - sat), 0.0, 1.0)

    # Preserve solid base presence inside waterYRange while attenuating dark rocky banks/frames
    mask = band * (0.62 + 0.38 * reflective_cue)
    mask = _gaussian_blur_f32(mask, radius=8.0)
    return np.clip(mask, 0.0, 1.0)


def _compute_glow_channel(rgb: np.ndarray, scene: dict[str, Any]) -> np.ndarray:
    """Build smooth warm emissive glow mask (B) hugging lightPos and warm highlights."""
    h, w, _ = rgb.shape
    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    light_pos = scene.get("lightPos", [0.5, 0.35])
    lx = float(np.clip(light_pos[0], 0.0, 1.0))
    ly = float(np.clip(light_pos[1], 0.0, 1.0))

    # Aspect-corrected radial Gaussian aura around lightPos
    aspect = w / float(h)
    dx = (u - lx) * aspect
    dy = v - ly
    dist2 = dx * dx + dy * dy

    core_aura = np.exp(-dist2 / (2.0 * (0.14 ** 2))).astype(np.float32)
    wide_aura = np.exp(-dist2 / (2.0 * (0.34 ** 2))).astype(np.float32)

    # Warm highlight detection (R > G > B & bright luminance)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    warm_bias = np.clip((r - b) * 1.35 + np.maximum(r - g, 0.0) * 0.55, 0.0, 1.0)
    warm_highlights = _smoothstep(0.48, 0.90, lum) * _smoothstep(0.06, 0.36, warm_bias)
    # Also catch very bright moon/sun/window highlights near the light source
    bright_cores = _smoothstep(0.76, 0.97, lum) * (0.35 + 0.65 * wide_aura)

    glow = np.clip(
        0.58 * core_aura + 0.52 * warm_highlights * (0.45 + 0.55 * wide_aura) + 0.35 * bright_cores,
        0.0,
        1.0,
    )
    glow = _gaussian_blur_f32(glow, radius=14.0)
    return np.clip(glow, 0.0, 1.0)


def bake_scene_aux(
    scene: dict[str, Any],
    width: int = 540,
    height: int = 960,
    plates_dir: Path = PLATES_DIR,
    aux_dir: Path = AUX_MAPS_DIR,
) -> Path:
    """Bake a single scene's 540x960 RGB auxiliary map and save to pipeline/aux_maps/<key>_aux.png."""
    key = scene["key"]
    plate_path = resolve_plate_path(key, plates_dir)
    plate_img = load_fitted_plate(plate_path, width, height)
    rgb = np.asarray(plate_img, dtype=np.float32) / 255.0

    depth_r = _compute_depth_channel(rgb, scene)
    water_g = _compute_water_channel(rgb, scene)
    glow_b = _compute_glow_channel(rgb, scene)

    aux_rgb = np.stack([depth_r, water_g, glow_b], axis=-1)
    aux_u8 = np.rint(np.clip(aux_rgb, 0.0, 1.0) * 255.0).astype(np.uint8)

    aux_dir.mkdir(parents=True, exist_ok=True)
    out_path = aux_dir / f"{key}_aux.png"
    Image.fromarray(aux_u8, mode="RGB").save(out_path, format="PNG", optimize=True)
    return out_path


def bake_all(
    scenes_json: Path = DEFAULT_SCENES_JSON,
    only_keys: Iterable[str] | None = None,
    plates_dir: Path = PLATES_DIR,
    aux_dir: Path = AUX_MAPS_DIR,
) -> list[Path]:
    """Bake auxiliary maps for all (or selected) scenes in scenes.json."""
    config = load_scenes_config(scenes_json)
    width = int(config["width"])
    height = int(config["height"])
    selected = set(only_keys) if only_keys else None

    outputs: list[Path] = []
    for scene in config["scenes"]:
        key = scene["key"]
        if selected is not None and key not in selected:
            continue
        out_path = bake_scene_aux(scene, width=width, height=height, plates_dir=plates_dir, aux_dir=aux_dir)
        print(f"[aux] baked {key:<18} -> {out_path.relative_to(PROJECT_ROOT)}")
        outputs.append(out_path)

    if selected is not None:
        found = {s["key"] for s in config["scenes"]}
        missing = sorted(selected - found)
        if missing:
            raise ValueError(f"Unknown scene key(s) in --only: {', '.join(missing)}")

    return outputs


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Bake 2.5D RGB auxiliary maps for Solstice/brand/pack scenes.")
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
        help="Comma-separated list of scene keys to bake (default: all).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    paths = resolve_brand_paths(args.brand, pack=args.pack)
    scenes_json = args.scenes_json or paths["scenes_json"]
    only = [k.strip() for k in args.only.split(",") if k.strip()] or None
    bake_all(
        scenes_json=scenes_json,
        only_keys=only,
        plates_dir=paths["plates_dir"],
        aux_dir=paths["aux_dir"],
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
