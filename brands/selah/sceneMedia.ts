import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';
import { getBrandSceneMedia as getWebSceneMedia } from './sceneMedia.web';

export function getBrandSceneMedia(key: HabitIconKey): BrandSceneMediaAsset {
  return getWebSceneMedia(key);
}
