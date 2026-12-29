#!/usr/bin/env python3
"""Solstice 2.5D Living Painterly Pipeline Orchestrator.

Runs the complete, repeatable animation build pipeline in one command:
  1. `bake_aux_maps`  — bakes 540x960 RGB auxiliary maps (depth, water, warm glow)
  2. `render_scene`   — renders 2.5D seamless 8s loops in parallel across vCPUs
  3. `qa_gate`        — verifies reels-motion-reviewer invariants & writes QA report

Usage:
  python3 pipeline/build_scenes.py
  python3 pipeline/build_scenes.py --only water,stretch --workers 4
  python3 pipeline/build_scenes.py --skip-qa
"""

from __future__ import annotations

import argparse
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from bake_aux_maps import (  # noqa: E402
    PROJECT_ROOT,
    bake_scene_aux,
    load_scenes_config,
    resolve_brand_paths,
)
from qa_gate import run_qa_gate  # noqa: E402
from render_scene import render_single_scene  # noqa: E402


def _render_worker(
    task: tuple[dict[str, Any], dict[str, Any], int, Path, Path, Path, Path],
) -> dict[str, Any]:
    """Top-level picklable worker for ProcessPoolExecutor."""
    scene, config, crf, plates_dir, aux_dir, out_dir, stills_dir = task
    return render_single_scene(
        scene,
        config,
        crf=crf,
        plates_dir=plates_dir,
        aux_dir=aux_dir,
        out_dir=out_dir,
        stills_root=stills_dir,
    )


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    default_workers = min(4, max(1, os.cpu_count() or 1))
    parser = argparse.ArgumentParser(
        description="Build 2.5D painterly scene assets (bake -> render -> QA) for Solstice or a brand skin."
    )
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
        help="Comma-separated scene keys to build (e.g. water,stretch).",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=default_workers,
        help=f"Parallel render worker count (default: {default_workers}).",
    )
    parser.add_argument(
        "--crf",
        type=int,
        default=23,
        help="H.264 CRF quality factor (default: 23).",
    )
    parser.add_argument(
        "--skip-bake",
        action="store_true",
        help="Skip auxiliary map baking (reuse existing aux_maps/*_aux.png).",
    )
    parser.add_argument(
        "--skip-qa",
        action="store_true",
        help="Skip automated reels-motion-reviewer QA gate after rendering.",
    )
    parser.add_argument(
        "--report",
        type=Path,
        default=None,
        help="Destination path for Markdown QA report (overrides --brand default).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    t_start = time.perf_counter()

    paths = resolve_brand_paths(args.brand, pack=args.pack)
    scenes_json = args.scenes_json or paths["scenes_json"]
    report_path = args.report or paths["report_path"]
    plates_dir = paths["plates_dir"]
    aux_dir = paths["aux_dir"]
    assets_dir = paths["assets_dir"]
    stills_dir = paths["stills_dir"]
    brand_label = args.brand.strip().lower() or "solstice"
    if args.pack.strip():
        brand_label = f"{brand_label}/{args.pack.strip().lower()}"

    config = load_scenes_config(scenes_json)
    all_scenes = config["scenes"]
    only_list = [k.strip() for k in args.only.split(",") if k.strip()]

    if only_list:
        by_key = {s["key"]: s for s in all_scenes}
        missing = [k for k in only_list if k not in by_key]
        if missing:
            print(f"[build] ERROR: Unknown scene key(s): {', '.join(missing)}", file=sys.stderr)
            return 2
        scenes = [by_key[k] for k in only_list]
    else:
        scenes = list(all_scenes)

    if not scenes:
        print("[build] No scenes matched.", file=sys.stderr)
        return 1

    width = int(config["width"])
    height = int(config["height"])
    workers = max(1, min(int(args.workers), len(scenes)))

    print(
        f"[build] 2.5D Pipeline ({brand_label}) — {len(scenes)} scene(s) | "
        f"{width}x{height} @ {config['fps']}fps ({config['frames']}f) | workers={workers}"
    )

    # Step 1: Bake RGB auxiliary maps
    if not args.skip_bake:
        t_bake = time.perf_counter()
        print("\n[1/3] Baking RGB auxiliary maps...")
        for scene in scenes:
            out_aux = bake_scene_aux(
                scene,
                width=width,
                height=height,
                plates_dir=plates_dir,
                aux_dir=aux_dir,
            )
            print(f"  [aux] {scene['key']:<18} -> {out_aux.relative_to(PROJECT_ROOT)}")
        print(f"[1/3] Baked {len(scenes)} aux map(s) in {time.perf_counter() - t_bake:.2f}s")
    else:
        print("\n[1/3] Skipping auxiliary map baking (--skip-bake)")

    # Step 2: Render 2.5D painterly loops in parallel
    t_render = time.perf_counter()
    print(f"\n[2/3] Rendering {len(scenes)} scene(s) with {workers} worker(s) (CRF {args.crf})...")
    tasks = [
        (scene, config, args.crf, plates_dir, aux_dir, assets_dir, stills_dir)
        for scene in scenes
    ]
    results_by_key: dict[str, dict[str, Any]] = {}

    if workers == 1:
        for task in tasks:
            res = _render_worker(task)
            results_by_key[res["key"]] = res
            print(
                f"  [render] {res['key']:<18} | {res['mp4_kb']:>6.1f} KB mp4 | "
                f"{res['webp_kb']:>5.1f} KB webp | {res['elapsed_s']:>5.2f}s"
            )
    else:
        with ProcessPoolExecutor(max_workers=workers) as pool:
            future_map = {pool.submit(_render_worker, task): task[0]["key"] for task in tasks}
            for fut in as_completed(future_map):
                key = future_map[fut]
                res = fut.result()
                results_by_key[key] = res
                print(
                    f"  [render] {res['key']:<18} | {res['mp4_kb']:>6.1f} KB mp4 | "
                    f"{res['webp_kb']:>5.1f} KB webp | {res['elapsed_s']:>5.2f}s"
                )

    total_mp4_kb = sum(r["mp4_kb"] for r in results_by_key.values())
    total_webp_kb = sum(r["webp_kb"] for r in results_by_key.values())
    print(
        f"[2/3] Rendered {len(scenes)} scene(s) in {time.perf_counter() - t_render:.2f}s "
        f"(total: {total_mp4_kb / 1024.0:.2f} MB mp4, {total_webp_kb:.0f} KB webp)"
    )

    # Step 3: Automated QA gate
    if args.skip_qa:
        print("\n[3/3] Skipping QA gate (--skip-qa)")
        print(f"\n[build] Completed in {time.perf_counter() - t_start:.2f}s")
        return 0

    print("\n[3/3] Running automated reels-motion-reviewer QA gate...")
    passed_all, _ = run_qa_gate(
        scenes_json=scenes_json,
        only_keys=[s["key"] for s in scenes],
        report_path=report_path,
        assets_dir=assets_dir,
    )
    print(f"\n[build] Pipeline finished in {time.perf_counter() - t_start:.2f}s")
    return 0 if passed_all else 1


if __name__ == "__main__":
    sys.exit(main())
