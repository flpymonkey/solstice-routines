import type { HabitIconKey } from './HabitIcon';
import type { SceneMediaAsset } from './sceneMedia';

export type { SceneMediaAsset };

/**
 * Web resolver: serves cached static assets from /scenes/<key>.mp4 & .webp
 * so Metro's Web JS bundle stays lean with zero inlined video binary bloat.
 */
export function getSceneMedia(key: HabitIconKey): SceneMediaAsset {
  const webVideoUri = `/scenes/${key}.mp4`;
  const webPosterUri = `/scenes/${key}.webp`;
  return {
    posterSource: { uri: webPosterUri },
    webPosterUri,
    webVideoUri,
    videoSource: { uri: webVideoUri },
  };
}
