import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';

// Native Metro static requires: 8 shared nature scenes + 4 bespoke Selah scenes
const NATIVE_SCENES: Partial<Record<HabitIconKey, BrandSceneMediaAsset>> = {
  prayer: {
    posterSource: require('./scenes/prayer.webp') as number,
    videoSource: require('./scenes/prayer.mp4') as number,
  },
  scripture: {
    posterSource: require('./scenes/scripture.webp') as number,
    videoSource: require('./scenes/scripture.mp4') as number,
  },
  breath: {
    posterSource: require('../../assets/scenes/breath.webp') as number,
    videoSource: require('../../assets/scenes/breath.mp4') as number,
  },
  sun: {
    posterSource: require('../../assets/scenes/sun.webp') as number,
    videoSource: require('../../assets/scenes/sun.mp4') as number,
  },
  walk: {
    posterSource: require('../../assets/scenes/walk.webp') as number,
    videoSource: require('../../assets/scenes/walk.mp4') as number,
  },
  tea: {
    posterSource: require('../../assets/scenes/tea.webp') as number,
    videoSource: require('../../assets/scenes/tea.mp4') as number,
  },
  olive: {
    posterSource: require('./scenes/olive.webp') as number,
    videoSource: require('./scenes/olive.mp4') as number,
  },
  sparkle: {
    posterSource: require('../../assets/scenes/sparkle.webp') as number,
    videoSource: require('../../assets/scenes/sparkle.mp4') as number,
  },
  moon: {
    posterSource: require('../../assets/scenes/moon.webp') as number,
    videoSource: require('../../assets/scenes/moon.mp4') as number,
  },
  journal: {
    posterSource: require('../../assets/scenes/journal.webp') as number,
    videoSource: require('../../assets/scenes/journal.mp4') as number,
  },
  examen: {
    posterSource: require('./scenes/examen.webp') as number,
    videoSource: require('./scenes/examen.mp4') as number,
  },
  music: {
    posterSource: require('../../assets/scenes/music.webp') as number,
    videoSource: require('../../assets/scenes/music.mp4') as number,
  },
};

export function getBrandSceneMedia(key: HabitIconKey): BrandSceneMediaAsset {
  return NATIVE_SCENES[key] ?? (NATIVE_SCENES.prayer as BrandSceneMediaAsset);
}
