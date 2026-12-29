import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';

const WINTER_NATIVE: Partial<Record<HabitIconKey, BrandSceneMediaAsset>> = {
  prayer: {
    posterSource: require('./packs/winter_advent/scenes/prayer.webp') as number,
    videoSource: require('./packs/winter_advent/scenes/prayer.mp4') as number,
  },
  scripture: {
    posterSource: require('./packs/winter_advent/scenes/scripture.webp') as number,
    videoSource: require('./packs/winter_advent/scenes/scripture.mp4') as number,
  },
  breath: {
    posterSource: require('./packs/winter_advent/scenes/breath.webp') as number,
    videoSource: require('./packs/winter_advent/scenes/breath.mp4') as number,
  },
  sun: {
    posterSource: require('./packs/winter_advent/scenes/sun.webp') as number,
    videoSource: require('./packs/winter_advent/scenes/sun.mp4') as number,
  },
};

export function getWinterAdventMedia(
  key: HabitIconKey
): BrandSceneMediaAsset | null {
  return WINTER_NATIVE[key] ?? null;
}
