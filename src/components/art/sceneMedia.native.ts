import type { HabitIconKey } from './HabitIcon';
import type { SceneMediaAsset } from './sceneMedia';

export type { SceneMediaAsset };

// Static Metro requires for native iOS & Android offline bundling
const NATIVE_SCENES: Record<HabitIconKey, SceneMediaAsset> = {
  water: {
    posterSource: require('../../../assets/scenes/water.webp') as number,
    videoSource: require('../../../assets/scenes/water.mp4') as number,
  },
  stretch: {
    posterSource: require('../../../assets/scenes/stretch.webp') as number,
    videoSource: require('../../../assets/scenes/stretch.mp4') as number,
  },
  breath: {
    posterSource: require('../../../assets/scenes/breath.webp') as number,
    videoSource: require('../../../assets/scenes/breath.mp4') as number,
  },
  sun: {
    posterSource: require('../../../assets/scenes/sun.webp') as number,
    videoSource: require('../../../assets/scenes/sun.mp4') as number,
  },
  walk: {
    posterSource: require('../../../assets/scenes/walk.webp') as number,
    videoSource: require('../../../assets/scenes/walk.mp4') as number,
  },
  tea: {
    posterSource: require('../../../assets/scenes/tea.webp') as number,
    videoSource: require('../../../assets/scenes/tea.mp4') as number,
  },
  leaf: {
    posterSource: require('../../../assets/scenes/leaf.webp') as number,
    videoSource: require('../../../assets/scenes/leaf.mp4') as number,
  },
  sparkle: {
    posterSource: require('../../../assets/scenes/sparkle.webp') as number,
    videoSource: require('../../../assets/scenes/sparkle.mp4') as number,
  },
  moon: {
    posterSource: require('../../../assets/scenes/moon.webp') as number,
    videoSource: require('../../../assets/scenes/moon.mp4') as number,
  },
  journal: {
    posterSource: require('../../../assets/scenes/journal.webp') as number,
    videoSource: require('../../../assets/scenes/journal.mp4') as number,
  },
  book: {
    posterSource: require('../../../assets/scenes/book.webp') as number,
    videoSource: require('../../../assets/scenes/book.mp4') as number,
  },
  music: {
    posterSource: require('../../../assets/scenes/music.webp') as number,
    videoSource: require('../../../assets/scenes/music.mp4') as number,
  },
};

export function getSceneMedia(key: HabitIconKey): SceneMediaAsset {
  return NATIVE_SCENES[key];
}
