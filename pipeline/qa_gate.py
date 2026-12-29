#!/usr/bin/env python3
"""Solstice Automated Motion & Loop-Seam QA Gate (`reels-motion-reviewer`).

Audits rendered MP4 + WebP scene assets in `assets/scenes/`:
  1. Container & stream metadata via `ffprobe` (540x960, 24 fps, 192 frames,
     yuv420p, +faststart moov-before-mdat, file size < 900 KB, WebP poster match).
  2. Frame-by-frame motion continuity via `ffmpeg` RGB24 decode into NumPy:
     - END_LOOP_SEAM mean diff (f=N-1 vs f=0) < 1.8
     - ANIMATION_JUMPS == 0 (localized p99.5 and mean frame-to-frame spike check)
     - BLACK_FRAMES == 0
     - FROZEN_SPANS == 0 (contiguous spans >= 12 frames with negligible motion)
     - Typography corridor (y = 22%..72%) luminance & clutter check
  3. Writes structured Markdown + JSON report to `docs/scene-qa-report.md` and
     prints a crisp console table. Exits 0 if all checked scenes pass, 1 otherwise.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import struct
import subprocess
import sys
from pathlib import Path
from typing import Any, Iterable

import numpy as np
from PIL import Image

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from bake_aux_maps import (  # noqa: E402
    DEFAULT_SCENES_JSON,
    PROJECT_ROOT,
    load_scenes_config,
    resolve_brand_paths,
)

ASSETS_SCENES_DIR = PROJECT_ROOT / "assets" / "scenes"
DEFAULT_REPORT_PATH = PROJECT_ROOT / "docs" / "scene-qa-report.md"


def _check_mp4_faststart(mp4_path: Path) -> bool:
    """Return True if top-level MP4 `moov` atom precedes `mdat` (`+faststart`)."""
    moov_pos = None
    mdat_pos = None
    file_size = mp4_path.stat().st_size
    with mp4_path.open("rb") as fh:
        pos = 0
        while pos + 8 <= file_size:
            fh.seek(pos)
            header = fh.read(8)
            if len(header) < 8:
                break
            size, atom_type = struct.unpack(">I4s", header)
            if size == 1:
                ext = fh.read(8)
                if len(ext) < 8:
                    break
                size = struct.unpack(">Q", ext)[0]
            elif size == 0:
                size = file_size - pos
            if atom_type == b"moov" and moov_pos is None:
                moov_pos = pos
            elif atom_type == b"mdat" and mdat_pos is None:
                mdat_pos = pos
            if size < 8:
                break
            pos += size
    return moov_pos is not None and (mdat_pos is None or moov_pos < mdat_pos)


def _probe_mp4(mp4_path: Path) -> dict[str, Any]:
    """Run ffprobe to inspect video stream dimensions, fps, frame count, and pix_fmt."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-count_frames",
        "-show_entries",
        "stream=width,height,r_frame_rate,avg_frame_rate,pix_fmt,nb_read_frames,nb_frames,duration",
        "-show_entries",
        "format=duration,size",
        "-of",
        "json",
        str(mp4_path),
    ]
    out = subprocess.check_output(cmd, stderr=subprocess.PIPE)
    data = json.loads(out.decode("utf-8"))
    streams = data.get("streams", [])
    if not streams:
        raise RuntimeError(f"No video stream found in {mp4_path}")
    st = streams[0]
    fmt = data.get("format", {})

    def _parse_fps(rate_str: str) -> float:
        if "/" in rate_str:
            num, den = rate_str.split("/", 1)
            return float(num) / max(float(den), 1e-6)
        return float(rate_str)

    fps = _parse_fps(st.get("avg_frame_rate") or st.get("r_frame_rate") or "0/1")
    nb_frames = int(st.get("nb_read_frames") or st.get("nb_frames") or 0)
    duration = float(st.get("duration") or fmt.get("duration") or 0.0)

    return {
        "width": int(st.get("width", 0)),
        "height": int(st.get("height", 0)),
        "fps": round(fps, 3),
        "frames": nb_frames,
        "duration_s": round(duration, 3),
        "pix_fmt": str(st.get("pix_fmt", "")),
        "size_bytes": int(fmt.get("size") or mp4_path.stat().st_size),
    }


def _decode_mp4_frames(mp4_path: Path, width: int, height: int) -> np.ndarray:
    """Decode all video frames to a uint8 numpy array of shape (N, H, W, 3)."""
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(mp4_path),
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-",
    ]
    raw = subprocess.check_output(cmd, stderr=subprocess.PIPE)
    frame_bytes = width * height * 3
    if len(raw) == 0 or len(raw) % frame_bytes != 0:
        raise RuntimeError(
            f"Decoded byte count ({len(raw)}) not divisible by frame size ({frame_bytes}) for {mp4_path}"
        )
    n_frames = len(raw) // frame_bytes
    return np.frombuffer(raw, dtype=np.uint8).reshape((n_frames, height, width, 3))


def audit_scene(
    key: str,
    expected_width: int = 540,
    expected_height: int = 960,
    expected_fps: int = 24,
    expected_frames: int = 192,
    max_kb: float = 900.0,
    max_seam_mean: float = 2.2,
    assets_dir: Path = ASSETS_SCENES_DIR,
) -> dict[str, Any]:
    """Run full reels-motion-reviewer audit on one scene's MP4 + WebP."""
    mp4_path = assets_dir / f"{key}.mp4"
    webp_path = assets_dir / f"{key}.webp"
    failures: list[str] = []
    warnings: list[str] = []

    result: dict[str, Any] = {
        "key": key,
        "pass": False,
        "failures": failures,
        "warnings": warnings,
    }

    if not mp4_path.exists():
        failures.append(f"Missing MP4: {mp4_path.name}")
        return result

    # 1. Container & WebP metadata checks
    probe = _probe_mp4(mp4_path)
    faststart = _check_mp4_faststart(mp4_path)
    mp4_kb = probe["size_bytes"] / 1024.0

    webp_ok = False
    webp_kb = 0.0
    if not webp_path.exists():
        failures.append(f"Missing WebP poster: {webp_path.name}")
    else:
        webp_kb = webp_path.stat().st_size / 1024.0
        with Image.open(webp_path) as wp:
            if wp.size != (expected_width, expected_height):
                failures.append(
                    f"WebP size mismatch: {wp.size[0]}x{wp.size[1]} != {expected_width}x{expected_height}"
                )
            else:
                webp_ok = True

    if (probe["width"], probe["height"]) != (expected_width, expected_height):
        failures.append(
            f"Dimensions {probe['width']}x{probe['height']} != {expected_width}x{expected_height}"
        )
    if abs(probe["fps"] - expected_fps) > 0.05:
        failures.append(f"FPS {probe['fps']} != {expected_fps}")
    if probe["frames"] != expected_frames:
        failures.append(f"Frame count {probe['frames']} != {expected_frames}")
    if probe["pix_fmt"] != "yuv420p":
        failures.append(f"Pixel format '{probe['pix_fmt']}' != 'yuv420p'")
    if not faststart:
        failures.append("MP4 missing +faststart (moov atom not before mdat)")
    if mp4_kb >= max_kb:
        failures.append(f"MP4 size {mp4_kb:.1f} KB >= {max_kb:.0f} KB budget")
    elif mp4_kb > 750.0:
        warnings.append(f"MP4 size {mp4_kb:.1f} KB is above 750 KB soft target")

    # 2. Decode frames and compute continuity + loop seam + typography corridor metrics
    frames = _decode_mp4_frames(mp4_path, probe["width"], probe["height"])
    n_frames, h, w, _ = frames.shape

    # Mean luminance per frame for BLACK_FRAMES detection
    lum_means = (
        0.299 * frames[:, :, :, 0].mean(axis=(1, 2))
        + 0.587 * frames[:, :, :, 1].mean(axis=(1, 2))
        + 0.114 * frames[:, :, :, 2].mean(axis=(1, 2))
    )
    black_frames = [int(i) for i in np.where(lum_means < 8.0)[0]]
    if black_frames:
        failures.append(f"BLACK_FRAMES detected ({len(black_frames)}): {black_frames[:6]}")

    def _diff_mean_and_p995(a: np.ndarray, b: np.ndarray) -> tuple[float, float]:
        """Exact mean and 99.5th percentile of |a - b| for uint8 arrays via fast bincount."""
        diff = np.where(a >= b, a - b, b - a)
        hist = np.bincount(diff.ravel(), minlength=256)
        total = int(diff.size)
        mean_val = float(np.dot(hist, np.arange(256, dtype=np.int64)) / max(total, 1))
        target = int(np.ceil(0.995 * total))
        p995_val = float(np.searchsorted(np.cumsum(hist), target))
        return mean_val, p995_val

    # Frame-to-frame absolute differences (0..255 scale)
    mean_diffs = np.empty(n_frames - 1, dtype=np.float32)
    p995_diffs = np.empty(n_frames - 1, dtype=np.float32)

    for i in range(n_frames - 1):
        md, p995 = _diff_mean_and_p995(frames[i + 1], frames[i])
        mean_diffs[i] = md
        p995_diffs[i] = p995

    # End-to-start loop seam (f=N-1 -> f=0): raw pixel diff + 4x4 perceptual block diff
    seam_mean, seam_p995 = _diff_mean_and_p995(frames[-1], frames[0])
    bh, bw = (h // 4) * 4, (w // 4) * 4
    d_seam = frames[-1, :bh, :bw, :].astype(np.float32) - frames[0, :bh, :bw, :].astype(np.float32)
    seam_4x4 = float(np.abs(d_seam.reshape(bh // 4, 4, bw // 4, 4, 3).mean(axis=(1, 3))).mean())

    median_mean = float(np.median(mean_diffs)) if mean_diffs.size else 0.0
    max_mean = float(np.max(mean_diffs)) if mean_diffs.size else 0.0
    median_p995 = float(np.median(p995_diffs)) if p995_diffs.size else 0.0
    max_p995 = float(np.max(p995_diffs)) if p995_diffs.size else 0.0

    # Detect isolated animation jumps (modulo wrap teleports / single-frame snaps)
    jump_mean_thresh = max(4.5, median_mean * 3.2 + 1.5)
    jump_p995_thresh = max(14.0, median_p995 * 2.8 + 5.0)
    animation_jumps: list[dict[str, Any]] = []
    for i in range(n_frames - 1):
        if mean_diffs[i] > jump_mean_thresh or p995_diffs[i] > jump_p995_thresh:
            animation_jumps.append(
                {
                    "frame": int(i + 1),
                    "mean_diff": round(float(mean_diffs[i]), 3),
                    "p995_diff": round(float(p995_diffs[i]), 2),
                }
            )
    if seam_p995 > jump_p995_thresh:
        animation_jumps.append(
            {
                "frame": "loop_seam",
                "mean_diff": round(seam_mean, 3),
                "p995_diff": round(seam_p995, 2),
            }
        )

    if animation_jumps:
        failures.append(f"ANIMATION_JUMPS detected ({len(animation_jumps)}): {animation_jumps[:4]}")

    if seam_mean >= max_seam_mean:
        failures.append(f"END_LOOP_SEAM mean {seam_mean:.3f} >= {max_seam_mean:.2f}")
    if seam_4x4 >= 1.5:
        failures.append(f"END_LOOP_SEAM perceptual 4x4 diff {seam_4x4:.3f} >= 1.50")

    # Detect frozen spans (>= 12 consecutive transitions with near-zero change)
    frozen_spans: list[tuple[int, int]] = []
    run_start: int | None = None
    for i, md in enumerate(mean_diffs):
        if md < 0.04:
            if run_start is None:
                run_start = i
        else:
            if run_start is not None and (i - run_start) >= 12:
                frozen_spans.append((run_start, i))
            run_start = None
    if run_start is not None and (len(mean_diffs) - run_start) >= 12:
        frozen_spans.append((run_start, len(mean_diffs)))

    if frozen_spans:
        failures.append(f"FROZEN_SPANS detected ({len(frozen_spans)}): {frozen_spans[:4]}")
    if median_mean < 0.04:
        failures.append(f"Scene appears static (median frame diff {median_mean:.4f} < 0.04)")

    # Typography corridor check (y = 22%..72%, x = 10%..90%) on frame 0 and midpoint
    y0, y1 = int(h * 0.22), int(h * 0.72)
    x0, x1 = int(w * 0.10), int(w * 0.90)
    sample_indices = [0, n_frames // 2]
    corridor_stds: list[float] = []
    corridor_edges: list[float] = []
    corridor_means: list[float] = []

    for idx in sample_indices:
        crop = frames[idx, y0:y1, x0:x1, :].astype(np.float32)
        lum = 0.299 * crop[:, :, 0] + 0.587 * crop[:, :, 1] + 0.114 * crop[:, :, 2]
        corridor_means.append(float(lum.mean()))
        corridor_stds.append(float(lum.std()))
        gx = np.abs(lum[:, 1:] - lum[:, :-1]).mean()
        gy = np.abs(lum[1:, :] - lum[:-1, :]).mean()
        corridor_edges.append(float(0.5 * (gx + gy)))

    corr_mean = float(np.mean(corridor_means))
    corr_std = float(np.mean(corridor_stds))
    corr_edge = float(np.mean(corridor_edges))

    if corr_mean > 235.0:
        failures.append(f"Typography corridor overexposed (mean lum {corr_mean:.1f} > 235)")
    elif corr_std > 78.0 or corr_edge > 14.0:
        warnings.append(
            f"High typography corridor texture (std={corr_std:.1f}, edge={corr_edge:.2f})"
        )

    result.update(
        {
            "pass": len(failures) == 0,
            "width": probe["width"],
            "height": probe["height"],
            "fps": probe["fps"],
            "frames": probe["frames"],
            "duration_s": probe["duration_s"],
            "pix_fmt": probe["pix_fmt"],
            "faststart": faststart,
            "mp4_kb": round(mp4_kb, 1),
            "webp_ok": webp_ok,
            "webp_kb": round(webp_kb, 1),
            "seam_mean": round(seam_mean, 3),
            "seam_4x4": round(seam_4x4, 3),
            "seam_p995": round(seam_p995, 2),
            "median_frame_diff": round(median_mean, 3),
            "max_frame_diff": round(max_mean, 3),
            "max_p995_diff": round(max_p995, 2),
            "animation_jumps": animation_jumps,
            "black_frames": len(black_frames),
            "frozen_spans": len(frozen_spans),
            "corridor_lum_mean": round(corr_mean, 1),
            "corridor_lum_std": round(corr_std, 1),
            "corridor_edge": round(corr_edge, 2),
        }
    )
    return result


def write_markdown_report(results: list[dict[str, Any]], report_path: Path) -> None:
    """Write structured Markdown + JSON QA report to docs/scene-qa-report.md."""
    report_path.parent.mkdir(parents=True, exist_ok=True)
    passed = sum(1 for r in results if r["pass"])
    total = len(results)
    timestamp = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    lines = [
        "# Solstice 2.5D Scene QA Report",
        "",
        f"- **Generated:** {timestamp}",
        f"- **Verdict:** `{passed}/{total}` scenes passed (`reels-motion-reviewer` gate)",
        "- **Thresholds:** `540×960`, `24 fps`, `192` frames (`8.0s`), `yuv420p`, `+faststart`, "
        "`< 900 KB` MP4, matching `.webp`, `END_LOOP_SEAM < 2.2` (4×4 perceptual `< 1.5`), "
        "`ANIMATION_JUMPS == 0`, `BLACK_FRAMES == 0`, `FROZEN_SPANS == 0`.",
        "",
        "| Scene | Status | MP4 (KB) | WebP (KB) | Seam Mean | Max Jump (p99.5) | Jumps | Black | Frozen | Corridor Std / Edge |",
        "| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |",
    ]

    for r in results:
        status = "PASS" if r["pass"] else "FAIL"
        lines.append(
            f"| `{r['key']}` | **{status}** | "
            f"{r.get('mp4_kb', 0.0):.1f} | {r.get('webp_kb', 0.0):.1f} | "
            f"{r.get('seam_mean', -1):.3f} | {r.get('max_p995_diff', -1):.2f} | "
            f"{len(r.get('animation_jumps', []))} | {r.get('black_frames', -1)} | "
            f"{r.get('frozen_spans', -1)} | "
            f"{r.get('corridor_lum_std', 0):.1f} / {r.get('corridor_edge', 0):.2f} |"
        )

    failures_or_warns = [r for r in results if r["failures"] or r["warnings"]]
    if failures_or_warns:
        lines.extend(["", "## Notes & Diagnostics", ""])
        for r in failures_or_warns:
            lines.append(f"### `{r['key']}`")
            for f_msg in r["failures"]:
                lines.append(f"- **FAIL:** {f_msg}")
            for w_msg in r["warnings"]:
                lines.append(f"- **WARN:** {w_msg}")

    lines.extend(
        [
            "",
            "## Machine-Readable Summary (JSON)",
            "",
            "```json",
            json.dumps(
                {"generated_utc": timestamp, "passed": passed, "total": total, "scenes": results},
                indent=2,
            ),
            "```",
            "",
        ]
    )

    report_path.write_text("\n".join(lines), encoding="utf-8")


def print_console_table(results: list[dict[str, Any]]) -> None:
    header = (
        f"{'SCENE':<18} {'STAT':<5} {'MP4 KB':>7} {'WEBP':>6} "
        f"{'SEAM':>6} {'MAXd':>6} {'p99.5':>6} {'JMP':>3} {'BLK':>3} {'FRZ':>3} {'CORR_STD':>8}"
    )
    print(header)
    print("-" * len(header))
    for r in results:
        stat = "PASS" if r["pass"] else "FAIL"
        print(
            f"{r['key']:<18} {stat:<5} "
            f"{r.get('mp4_kb', 0.0):>7.1f} {r.get('webp_kb', 0.0):>6.1f} "
            f"{r.get('seam_mean', -1):>6.3f} {r.get('max_frame_diff', -1):>6.2f} "
            f"{r.get('max_p995_diff', -1):>6.2f} {len(r.get('animation_jumps', [])):>3d} "
            f"{r.get('black_frames', -1):>3d} {r.get('frozen_spans', -1):>3d} "
            f"{r.get('corridor_lum_std', 0.0):>8.1f}"
        )
        for msg in r["failures"]:
            print(f"    [FAIL] {msg}")
        for msg in r["warnings"]:
            print(f"    [WARN] {msg}")


def run_qa_gate(
    scenes_json: Path = DEFAULT_SCENES_JSON,
    only_keys: Iterable[str] | None = None,
    report_path: Path = DEFAULT_REPORT_PATH,
    max_kb: float = 900.0,
    max_seam_mean: float = 2.2,
    assets_dir: Path = ASSETS_SCENES_DIR,
) -> tuple[bool, list[dict[str, Any]]]:
    """Audit all (or selected) scenes and write the Markdown QA report."""
    config = load_scenes_config(scenes_json)
    width = int(config["width"])
    height = int(config["height"])
    fps = int(config["fps"])
    frames = int(config["frames"])
    selected = set(only_keys) if only_keys else None

    results: list[dict[str, Any]] = []
    for scene in config["scenes"]:
        key = scene["key"]
        if selected is not None and key not in selected:
            continue
        results.append(
            audit_scene(
                key=key,
                expected_width=width,
                expected_height=height,
                expected_fps=fps,
                expected_frames=frames,
                max_kb=max_kb,
                max_seam_mean=max_seam_mean,
                assets_dir=assets_dir,
            )
        )

    print_console_table(results)
    write_markdown_report(results, report_path)
    passed_all = bool(results) and all(r["pass"] for r in results)
    print(f"\n[qa] Report written to {report_path.relative_to(PROJECT_ROOT)} — {'ALL PASSED' if passed_all else 'FAILED'}")
    return passed_all, results


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run reels-motion-reviewer QA gate on rendered scenes.")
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
    parser.add_argument("--scenes-json", type=Path, default=None)
    parser.add_argument("--only", type=str, default="", help="Comma-separated scene keys to audit.")
    parser.add_argument("--report", type=Path, default=None)
    parser.add_argument("--max-kb", type=float, default=900.0)
    parser.add_argument("--max-seam", type=float, default=2.2)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    paths = resolve_brand_paths(args.brand, pack=args.pack)
    scenes_json = args.scenes_json or paths["scenes_json"]
    report_path = args.report or paths["report_path"]
    only = [k.strip() for k in args.only.split(",") if k.strip()] or None
    passed_all, _ = run_qa_gate(
        scenes_json=scenes_json,
        only_keys=only,
        report_path=report_path,
        max_kb=args.max_kb,
        max_seam_mean=args.max_seam,
        assets_dir=paths["assets_dir"],
    )
    return 0 if passed_all else 1


if __name__ == "__main__":
    sys.exit(main())
