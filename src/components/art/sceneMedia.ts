import type { AVPlaybackSource } from 'expo-av';
import type { ImageSourcePropType } from 'react-native';
import type { HabitIconKey } from './HabitIcon';

export interface SceneMediaAsset {
  /** Instant static poster source for React Native <Image> */
  posterSource: ImageSourcePropType;
  /** Static Web URL for <video poster> / <img> (present on Web) */
  webPosterUri?: string;
  /** Static Web URL for <video src> (present on Web) */
  webVideoUri?: string;
  /** Playback source for expo-av <Video> */
  videoSource: AVPlaybackSource;
}

/**
 * Default / TypeScript fallback resolver (Web static URLs from public/scenes -> dist/scenes).
 * Metro automatically resolves sceneMedia.web.ts on Web and sceneMedia.native.ts on iOS/Android.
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
