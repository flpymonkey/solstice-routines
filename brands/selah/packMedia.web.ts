import type { BrandSceneMediaAsset } from '../../src/brand/types';
import type { HabitIconKey } from '../../src/types/routine';

const WINTER_KEYS = new Set<HabitIconKey>(['prayer', 'scripture', 'breath', 'sun']);

export function getWinterAdventMedia(
  key: HabitIconKey
): BrandSceneMediaAsset | null {
  if (!WINTER_KEYS.has(key)) return null;
  const webVideoUri = `/scenes/packs/winter_advent/${key}.mp4`;
  const webPosterUri = `/scenes/packs/winter_advent/${key}.webp`;
  return {
    posterSource: { uri: webPosterUri },
    videoSource: { uri: webVideoUri },
    webPosterUri,
    webVideoUri,
  };
}
