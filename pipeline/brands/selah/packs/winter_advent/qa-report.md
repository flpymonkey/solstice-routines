# Solstice 2.5D Scene QA Report

- **Generated:** 2026-12-29 18:32:40 UTC
- **Verdict:** `4/4` scenes passed (`reels-motion-reviewer` gate)
- **Thresholds:** `540×960`, `24 fps`, `192` frames (`8.0s`), `yuv420p`, `+faststart`, `< 900 KB` MP4, matching `.webp`, `END_LOOP_SEAM < 2.2` (4×4 perceptual `< 1.5`), `ANIMATION_JUMPS == 0`, `BLACK_FRAMES == 0`, `FROZEN_SPANS == 0`.

| Scene | Status | MP4 (KB) | WebP (KB) | Seam Mean | Max Jump (p99.5) | Jumps | Black | Frozen | Corridor Std / Edge |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `prayer` | **PASS** | 308.0 | 41.6 | 2.058 | 5.00 | 0 | 0 | 0 | 45.8 / 2.90 |
| `scripture` | **PASS** | 280.3 | 33.3 | 1.880 | 4.00 | 0 | 0 | 0 | 60.2 / 3.03 |
| `breath` | **PASS** | 354.0 | 33.5 | 1.936 | 7.00 | 0 | 0 | 0 | 33.9 / 1.95 |
| `sun` | **PASS** | 332.9 | 32.6 | 1.913 | 4.00 | 0 | 0 | 0 | 33.5 / 2.17 |

## Machine-Readable Summary (JSON)

```json
{
  "generated_utc": "2026-12-29 18:32:40 UTC",
  "passed": 4,
  "total": 4,
  "scenes": [
    {
      "key": "prayer",
      "pass": true,
      "failures": [],
      "warnings": [],
      "width": 540,
      "height": 960,
      "fps": 24.0,
      "frames": 192,
      "duration_s": 8.0,
      "pix_fmt": "yuv420p",
      "faststart": true,
      "mp4_kb": 308.0,
      "webp_ok": true,
      "webp_kb": 41.6,
      "seam_mean": 2.058,
      "seam_4x4": 1.339,
      "seam_p995": 10.0,
      "median_frame_diff": 0.224,
      "max_frame_diff": 0.313,
      "max_p995_diff": 5.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 177.7,
      "corridor_lum_std": 45.8,
      "corridor_edge": 2.9
    },
    {
      "key": "scripture",
      "pass": true,
      "failures": [],
      "warnings": [],
      "width": 540,
      "height": 960,
      "fps": 24.0,
      "frames": 192,
      "duration_s": 8.0,
      "pix_fmt": "yuv420p",
      "faststart": true,
      "mp4_kb": 280.3,
      "webp_ok": true,
      "webp_kb": 33.3,
      "seam_mean": 1.88,
      "seam_4x4": 1.226,
      "seam_p995": 9.0,
      "median_frame_diff": 0.178,
      "max_frame_diff": 0.264,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 129.2,
      "corridor_lum_std": 60.2,
      "corridor_edge": 3.03
    },
    {
      "key": "breath",
      "pass": true,
      "failures": [],
      "warnings": [],
      "width": 540,
      "height": 960,
      "fps": 24.0,
      "frames": 192,
      "duration_s": 8.0,
      "pix_fmt": "yuv420p",
      "faststart": true,
      "mp4_kb": 354.0,
      "webp_ok": true,
      "webp_kb": 33.5,
      "seam_mean": 1.936,
      "seam_4x4": 1.104,
      "seam_p995": 11.0,
      "median_frame_diff": 0.267,
      "max_frame_diff": 0.385,
      "max_p995_diff": 7.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 172.7,
      "corridor_lum_std": 33.9,
      "corridor_edge": 1.95
    },
    {
      "key": "sun",
      "pass": true,
      "failures": [],
      "warnings": [],
      "width": 540,
      "height": 960,
      "fps": 24.0,
      "frames": 192,
      "duration_s": 8.0,
      "pix_fmt": "yuv420p",
      "faststart": true,
      "mp4_kb": 332.9,
      "webp_ok": true,
      "webp_kb": 32.6,
      "seam_mean": 1.913,
      "seam_4x4": 1.157,
      "seam_p995": 9.0,
      "median_frame_diff": 0.2,
      "max_frame_diff": 0.307,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 86.9,
      "corridor_lum_std": 33.5,
      "corridor_edge": 2.17
    }
  ]
}
```
