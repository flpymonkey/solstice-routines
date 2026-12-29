import React from "react";
import { Composition } from "remotion";
import scenesManifest from "../../scenes.json";
import {
  PainterlyShaderScene,
  type PainterlyShaderSceneProps,
  type SceneManifestEntry,
} from "./PainterlyShaderScene";

interface ScenesManifestFile {
  fps?: number;
  frames?: number;
  width?: number;
  height?: number;
  scenes: SceneManifestEntry[];
}

const manifest = scenesManifest as unknown as ScenesManifestFile;
const FPS = manifest.fps ?? 24;
const FRAMES = manifest.frames ?? 192;
const APP_W = manifest.width ?? 540;
const APP_H = manifest.height ?? 960;

export const RemotionRoot: React.FC = () => {
  const scenes = manifest.scenes ?? [];

  return (
    <>
      {scenes.map((scene) => {
        const appProps: PainterlyShaderSceneProps = {
          scene,
          showOverlay: false,
        };
        const reelProps: PainterlyShaderSceneProps = {
          scene,
          showOverlay: true,
        };

        return (
          <React.Fragment key={scene.key}>
            {/* Solstice mobile app composition (540x960 @ 24fps, 8.0s loop) */}
            <Composition
              id={`${scene.key}-app`}
              component={PainterlyShaderScene}
              durationInFrames={FRAMES}
              fps={FPS}
              width={APP_W}
              height={APP_H}
              defaultProps={appProps}
            />

            {/* HD Social Reels / Shorts export composition (1080x1920 @ 24fps, 8.0s loop) */}
            <Composition
              id={`${scene.key}-reel`}
              component={PainterlyShaderScene}
              durationInFrames={FRAMES}
              fps={FPS}
              width={1080}
              height={1920}
              defaultProps={reelProps}
            />
          </React.Fragment>
        );
      })}
    </>
  );
};
