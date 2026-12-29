import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';

const WINTER_NATIVE: Partial<Record<HabitIconKey, BrandSceneMediaAsset>> = {
  water: {
    posterSource: require('./packs/winter_nordic/scenes/water.webp') as number,
    videoSource: require('./packs/winter_nordic/scenes/water.mp4') as number,
  },
  stretch: {
    posterSource: require('./packs/winter_nordic/scenes/stretch.webp') as number,
    videoSource: require('./packs/winter_nordic/scenes/stretch.mp4') as number,
  },
  breath: {
    posterSource: require('./packs/winter_nordic/scenes/breath.webp') as number,
    videoSource: require('./packs/winter_nordic/scenes/breath.mp4') as number,
  },
  sun: {
    posterSource: require('./packs/winter_nordic/scenes/sun.webp') as number,
    videoSource: require('./packs/winter_nordic/scenes/sun.mp4') as number,
  },
};

export function getWinterNordicMedia(
  key: HabitIconKey
): BrandSceneMediaAsset | null {
  return WINTER_NATIVE[key] ?? null;
}
