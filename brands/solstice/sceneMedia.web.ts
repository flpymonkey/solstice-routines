import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';

export function getBrandSceneMedia(key: HabitIconKey): BrandSceneMediaAsset {
  const webVideoUri = `/scenes/${key}.mp4`;
  const webPosterUri = `/scenes/${key}.webp`;
  return {
    posterSource: { uri: webPosterUri },
    videoSource: { uri: webVideoUri },
    webPosterUri,
    webVideoUri,
  };
}
