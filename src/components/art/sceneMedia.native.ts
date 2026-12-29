import { activeBrand } from '../../brand';
import type { HabitIconKey } from './HabitIcon';
import type { SceneMediaAsset } from './sceneMedia';

export type { SceneMediaAsset };

export function getSceneMedia(key: HabitIconKey): SceneMediaAsset {
  return activeBrand.getSceneMedia(key);
}
