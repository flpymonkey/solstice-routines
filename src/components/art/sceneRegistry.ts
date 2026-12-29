import { activeBrand } from '../../brand';
import type { BrandSceneDescriptor, BrandSceneMediaAsset } from '../../brand/types';
import { HABIT_ICON_KEYS, type HabitIconKey } from './HabitIcon';

export type SceneDescriptor = BrandSceneDescriptor;
export type SceneMediaAsset = BrandSceneMediaAsset;

export const SCENE_KEYS: readonly HabitIconKey[] = activeBrand.iconKeys ?? HABIT_ICON_KEYS;
export const SCENE_REGISTRY = activeBrand.scenes;

export function getSceneDescriptor(key: HabitIconKey): SceneDescriptor {
  const fromBrand = activeBrand.scenes[key];
  if (fromBrand) {
    return fromBrand;
  }
  const fallbackKey = activeBrand.iconKeys[0] ?? 'sun';
  const fallback = activeBrand.scenes[fallbackKey];
  if (fallback) {
    return fallback;
  }
  return {
    key,
    title: 'Quiet Sanctuary',
    atmosphere: 'Gentle painterly light',
    webVideoUri: `/scenes/${key}.mp4`,
    webPosterUri: `/scenes/${key}.webp`,
  };
}

export function getSceneMedia(key: HabitIconKey): SceneMediaAsset {
  return activeBrand.getSceneMedia(key);
}
