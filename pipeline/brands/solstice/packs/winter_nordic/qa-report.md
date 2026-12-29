# Solstice 2.5D Scene QA Report

- **Generated:** 2026-12-29 18:31:44 UTC
- **Verdict:** `4/4` scenes passed (`reels-motion-reviewer` gate)
- **Thresholds:** `540×960`, `24 fps`, `192` frames (`8.0s`), `yuv420p`, `+faststart`, `< 900 KB` MP4, matching `.webp`, `END_LOOP_SEAM < 2.2` (4×4 perceptual `< 1.5`), `ANIMATION_JUMPS == 0`, `BLACK_FRAMES == 0`, `FROZEN_SPANS == 0`.

| Scene | Status | MP4 (KB) | WebP (KB) | Seam Mean | Max Jump (p99.5) | Jumps | Black | Frozen | Corridor Std / Edge |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `water` | **PASS** | 232.0 | 29.6 | 1.783 | 5.00 | 0 | 0 | 0 | 47.1 / 3.05 |
| `stretch` | **PASS** | 272.9 | 36.1 | 1.913 | 5.00 | 0 | 0 | 0 | 51.8 / 2.81 |
| `breath` | **PASS** | 330.7 | 31.1 | 1.873 | 7.00 | 0 | 0 | 0 | 26.5 / 1.95 |
| `sun` | **PASS** | 269.2 | 32.1 | 1.806 | 4.00 | 0 | 0 | 0 | 46.2 / 2.50 |

## Machine-Readable Summary (JSON)

```json
{
  "generated_utc": "2026-12-29 18:31:44 UTC",
  "passed": 4,
  "total": 4,
  "scenes": [
    {
      "key": "water",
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
      "mp4_kb": 232.0,
      "webp_ok": true,
      "webp_kb": 29.6,
      "seam_mean": 1.783,
      "seam_4x4": 1.137,
      "seam_p995": 9.0,
      "median_frame_diff": 0.155,
      "max_frame_diff": 0.232,
      "max_p995_diff": 5.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 169.0,
      "corridor_lum_std": 47.1,
      "corridor_edge": 3.05
    },
    {
      "key": "stretch",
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
      "mp4_kb": 272.9,
      "webp_ok": true,
      "webp_kb": 36.1,
      "seam_mean": 1.913,
      "seam_4x4": 1.287,
      "seam_p995": 10.0,
      "median_frame_diff": 0.198,
      "max_frame_diff": 0.298,
      "max_p995_diff": 5.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 167.8,
      "corridor_lum_std": 51.8,
      "corridor_edge": 2.81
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
      "mp4_kb": 330.7,
      "webp_ok": true,
      "webp_kb": 31.1,
      "seam_mean": 1.873,
      "seam_4x4": 1.087,
      "seam_p995": 11.0,
      "median_frame_diff": 0.277,
      "max_frame_diff": 0.428,
      "max_p995_diff": 7.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 205.1,
      "corridor_lum_std": 26.5,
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
      "mp4_kb": 269.2,
      "webp_ok": true,
      "webp_kb": 32.1,
      "seam_mean": 1.806,
      "seam_4x4": 1.17,
      "seam_p995": 9.0,
      "median_frame_diff": 0.167,
      "max_frame_diff": 0.233,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 133.9,
      "corridor_lum_std": 46.2,
      "corridor_edge": 2.5
    }
  ]
}
```
