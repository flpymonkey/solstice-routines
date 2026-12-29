# Solstice 2.5D Scene QA Report

- **Generated:** 2026-12-29 16:35:13 UTC
- **Verdict:** `4/4` scenes passed (`reels-motion-reviewer` gate)
- **Thresholds:** `540×960`, `24 fps`, `192` frames (`8.0s`), `yuv420p`, `+faststart`, `< 900 KB` MP4, matching `.webp`, `END_LOOP_SEAM < 2.2` (4×4 perceptual `< 1.5`), `ANIMATION_JUMPS == 0`, `BLACK_FRAMES == 0`, `FROZEN_SPANS == 0`.

| Scene | Status | MP4 (KB) | WebP (KB) | Seam Mean | Max Jump (p99.5) | Jumps | Black | Frozen | Corridor Std / Edge |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `prayer` | **PASS** | 318.2 | 41.3 | 2.025 | 4.00 | 0 | 0 | 0 | 47.7 / 2.52 |
| `scripture` | **PASS** | 317.7 | 33.8 | 1.850 | 4.00 | 0 | 0 | 0 | 59.3 / 2.64 |
| `olive` | **PASS** | 338.5 | 45.3 | 2.157 | 5.00 | 0 | 0 | 0 | 45.4 / 3.53 |
| `examen` | **PASS** | 296.8 | 31.2 | 2.021 | 4.00 | 0 | 0 | 0 | 26.5 / 2.19 |

## Machine-Readable Summary (JSON)

```json
{
  "generated_utc": "2026-12-29 16:35:13 UTC",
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
      "mp4_kb": 318.2,
      "webp_ok": true,
      "webp_kb": 41.3,
      "seam_mean": 2.025,
      "seam_4x4": 1.326,
      "seam_p995": 9.0,
      "median_frame_diff": 0.245,
      "max_frame_diff": 0.341,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 163.7,
      "corridor_lum_std": 47.7,
      "corridor_edge": 2.52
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
      "mp4_kb": 317.7,
      "webp_ok": true,
      "webp_kb": 33.8,
      "seam_mean": 1.85,
      "seam_4x4": 1.074,
      "seam_p995": 10.0,
      "median_frame_diff": 0.183,
      "max_frame_diff": 0.256,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 121.1,
      "corridor_lum_std": 59.3,
      "corridor_edge": 2.64
    },
    {
      "key": "olive",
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
      "mp4_kb": 338.5,
      "webp_ok": true,
      "webp_kb": 45.3,
      "seam_mean": 2.157,
      "seam_4x4": 1.368,
      "seam_p995": 10.0,
      "median_frame_diff": 0.277,
      "max_frame_diff": 0.41,
      "max_p995_diff": 5.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 139.6,
      "corridor_lum_std": 45.4,
      "corridor_edge": 3.53
    },
    {
      "key": "examen",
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
      "mp4_kb": 296.8,
      "webp_ok": true,
      "webp_kb": 31.2,
      "seam_mean": 2.021,
      "seam_4x4": 1.321,
      "seam_p995": 10.0,
      "median_frame_diff": 0.195,
      "max_frame_diff": 0.297,
      "max_p995_diff": 4.0,
      "animation_jumps": [],
      "black_frames": 0,
      "frozen_spans": 0,
      "corridor_lum_mean": 71.9,
      "corridor_lum_std": 26.5,
      "corridor_edge": 2.19
    }
  ]
}
```
