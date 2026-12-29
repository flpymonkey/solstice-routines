import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { noise2D } from "@remotion/noise";
import { evolvePath } from "@remotion/paths";
import { formatHex, interpolate as culoriInterpolate } from "culori";
import * as THREE from "three";

export interface ParticleConfig {
  type: "dust" | "mist" | "steam" | "pollen" | "rain" | "fireflies" | "ripple";
  count: number;
  color: [number, number, number] | string;
  speed: number;
  opacity: number;
}

export interface SceneManifestEntry {
  key: string;
  period?: string;
  title: string;
  defaultHabitTitle?: string;
  palette?: Record<string, string> | string[];
  parallaxAmp: number;
  breezeDir: number;
  hasWater: boolean;
  waterYRange?: [number, number];
  lightPos: [number, number];
  lightColor: [number, number, number] | string;
  lightIntensity: number;
  lightFlicker: number;
  particles?: ParticleConfig | ParticleConfig[];
}

export interface PainterlyShaderSceneProps {
  scene: SceneManifestEntry;
  /** Optional editorial typography & illuminated gold-leaf overlay for 1080x1920 social exports */
  showOverlay?: boolean;
  /** Custom hook copy when exporting a social Reel/Short */
  hookLine?: string;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * SwiftShader-safe 2.5D Painterly Fragment Shader (`painterly-shader-recipes`):
 *   - Strictly <= 3 texture2D fetches per pixel (uAuxMap base, uPlate displaced, uAuxMap displaced)
 *   - Closed-circle 2*PI periodic wave phases for zero loop seam snap
 *   - Analytic chiaroscuro point relighting + warm optical halation + stationary Belgian linen weave
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform sampler2D uPlate;
  uniform sampler2D uAuxMap;
  uniform float uCycle;
  uniform float uZoom;
  uniform vec2 uParallax;
  uniform float uBreezeDir;
  uniform float uHasWater;
  uniform vec2 uLightPos;
  uniform vec3 uLightColor;
  uniform float uLightIntensity;
  uniform float uFlicker;
  uniform vec2 uResolution;

  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    // 1. Overscanned breathing zoom UV
    vec2 zoomUv = vec2(0.5) + (vUv - vec2(0.5)) / uZoom;

    // Fetch #1: RGB Aux Map at base UV (R=depth, G=water mask, B=emissive glow)
    vec3 auxBase = texture2D(uAuxMap, clamp(zoomUv, vec2(0.005), vec2(0.995))).rgb;
    float depth = auxBase.r;
    float waterMask = auxBase.g * uHasWater;

    // 2. Single-tap smooth 2.5D depth parallax
    vec2 sampleUv = zoomUv - (depth - 0.45) * uParallax;

    // 3. 2-Octave periodic water refraction & caustic shimmer (exact integer cycle harmonics)
    float causticGlint = 0.0;
    if (waterMask > 0.02) {
      float invY = 1.0 - vUv.y;
      float w1 = sin(invY * 42.0 + 2.0 * uCycle + vUv.x * 5.0 * uBreezeDir);
      float w2 = cos(vUv.x * 28.0 - 1.0 * uCycle * uBreezeDir + invY * 12.0);
      float wave = w1 + 0.6 * w2;

      float atten = waterMask * (1.0 - 0.32 * depth);
      sampleUv.x += wave * 0.0022 * atten;
      sampleUv.y += (w1 * 0.65 - w2 * 0.45) * 0.0013 * waterMask;

      float coneW = 0.13 + 0.22 * max(0.0, uLightPos.y - vUv.y);
      float specCol = exp(-pow((vUv.x - uLightPos.x) / coneW, 2.0));
      float glint = pow(clamp(w1 * w2, 0.0, 1.0), 2.1);
      causticGlint = glint * waterMask * specCol * 0.14 * uLightIntensity * uFlicker;
    }

    vec2 clampedUv = clamp(sampleUv, vec2(0.005), vec2(0.995));

    // Fetch #2: Painted plate color at parallax + water-refracted coordinate
    vec3 col = texture2D(uPlate, clampedUv).rgb;

    // Fetch #3: Aligned aux glow/depth at displaced coordinate
    vec3 auxDisplaced = texture2D(uAuxMap, clampedUv).rgb;
    float glowMask = auxDisplaced.b;
    float fgWeight = smoothstep(0.45, 0.92, auxDisplaced.r);

    // Add golden/moonlight water caustics via screen blend
    col += (vec3(1.0) - col) * (causticGlint * uLightColor);

    // 4. Analytic chiaroscuro point relighting + warm optical halation
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 dLight = vec2((vUv.x - uLightPos.x) * aspect, vUv.y - uLightPos.y);
    float lightRadial = exp(-length(dLight) * 2.55);
    float halation = clamp(
      uLightIntensity * uFlicker * (0.24 * glowMask + 0.13 * lightRadial * (0.35 + 0.65 * fgWeight)),
      0.0,
      0.55
    );
    col += (vec3(1.0) - col) * (halation * uLightColor);

    // 5. Stationary Belgian linen canvas weave + subtle painterly grain
    vec2 px = vUv * uResolution;
    float warp = sin(px.x * 2.4166) * (0.78 + 0.22 * sin(px.y * 0.09 + px.x * 0.03));
    float weft = sin(px.y * 2.2440) * (0.78 + 0.22 * cos(px.x * 0.08 - px.y * 0.025));
    float weave = (0.5 * (warp + weft) + 0.25 * (warp * weft));
    float micro = (hash12(floor(px)) - 0.5) * 0.55;
    col += vec3((0.72 * weave + 0.28 * micro) * 0.022);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function toRgbVec3(
  value: [number, number, number] | string | undefined,
  fallback: [number, number, number]
): THREE.Vector3 {
  if (!value) {
    return new THREE.Vector3(...fallback);
  }
  if (typeof value === "string") {
    const clean = value.replace("#", "").trim();
    if (clean.length === 6) {
      return new THREE.Vector3(
        parseInt(clean.slice(0, 2), 16) / 255,
        parseInt(clean.slice(2, 4), 16) / 255,
        parseInt(clean.slice(4, 6), 16) / 255
      );
    }
    return new THREE.Vector3(...fallback);
  }
  const maxV = Math.max(value[0], value[1], value[2]);
  const scale = maxV > 1 ? 1 / 255 : 1;
  return new THREE.Vector3(value[0] * scale, value[1] * scale, value[2] * scale);
}

interface ShaderQuadProps {
  plateTex: THREE.Texture;
  auxTex: THREE.Texture;
  scene: SceneManifestEntry;
  cycle: number;
  flicker: number;
  glWidth: number;
  glHeight: number;
}

const ShaderQuad: React.FC<ShaderQuadProps> = ({
  plateTex,
  auxTex,
  scene,
  cycle,
  flicker,
  glWidth,
  glHeight,
}) => {
  const lightRgb = useMemo(
    () => toRgbVec3(scene.lightColor, [1.0, 0.86, 0.62]),
    [scene.lightColor]
  );

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uPlate: { value: plateTex },
        uAuxMap: { value: auxTex },
        uCycle: { value: 0 },
        uZoom: { value: 1.045 },
        uParallax: { value: new THREE.Vector2(0, 0) },
        uBreezeDir: { value: scene.breezeDir >= 0 ? 1 : -1 },
        uHasWater: { value: scene.hasWater ? 1 : 0 },
        uLightPos: { value: new THREE.Vector2(scene.lightPos[0], 1.0 - scene.lightPos[1]) },
        uLightColor: { value: lightRgb },
        uLightIntensity: { value: scene.lightIntensity },
        uFlicker: { value: 1.0 },
        uResolution: { value: new THREE.Vector2(glWidth, glHeight) },
      },
      depthWrite: false,
      depthTest: false,
    });
  }, [plateTex, auxTex, scene, lightRgb, glWidth, glHeight]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  // Deterministically update uniforms from current Remotion frame (never useFrame clock!)
  const amp = Math.min(Math.max(scene.parallaxAmp ?? 0.015, 0), 0.02);
  const zoom = 1.045 + 0.012 * (0.5 - 0.5 * Math.cos(cycle));
  const px = Math.sin(cycle) * amp;
  // Invert Y sign in WebGL UV space (v=1 at top)
  const py = -(Math.cos(cycle) - 1.0) * amp * 0.42;

  material.uniforms.uCycle.value = cycle;
  material.uniforms.uZoom.value = zoom;
  material.uniforms.uParallax.value.set(px, py);
  material.uniforms.uFlicker.value = flicker;
  material.uniforms.uResolution.value.set(glWidth, glHeight);

  return (
    <mesh material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
};

export const PainterlyShaderScene: React.FC<PainterlyShaderSceneProps> = ({
  scene,
  showOverlay = false,
  hookLine,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  // Closed-circle loop phase (frame / durationInFrames so frame N-1 wraps cleanly into frame 0)
  const progress = frame / Math.max(durationInFrames, 1);
  const cycle = progress * Math.PI * 2;

  // Organic closed-circle @remotion/noise chiaroscuro flicker (100% deterministic & loop-seamless)
  const noiseSample = noise2D(
    `solstice-flicker-${scene.key}`,
    Math.cos(cycle) * 1.4,
    Math.sin(cycle) * 1.4
  );
  const flicker = 1.0 + (scene.lightFlicker ?? 0.14) * noiseSample;

  // OKLCH pigment glaze accent via culori for optional social overlay
  const goldAccentHex = useMemo(() => {
    const mix = culoriInterpolate(["#D8B46A", "#F6E7C8"], "oklch");
    return formatHex(mix(0.45)) ?? "#E8CF99";
  }, []);

  // Load paired plate + RGB aux map textures with delayRender guard
  const [textures, setTextures] = useState<{
    plate: THREE.Texture;
    aux: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    const handle = delayRender(`Loading plate & aux map for ${scene.key}`);
    const loader = new THREE.TextureLoader();
    let cancelled = false;
    let loadedPlate: THREE.Texture | null = null;
    let loadedAux: THREE.Texture | null = null;

    const plateUrl = staticFile(`plates/${scene.key}.png`);
    const auxUrl = staticFile(`aux_maps/${scene.key}_aux.png`);

    Promise.all([loader.loadAsync(plateUrl), loader.loadAsync(auxUrl)])
      .then(([pTex, aTex]) => {
        if (cancelled) {
          pTex.dispose();
          aTex.dispose();
          return;
        }
        pTex.colorSpace = THREE.SRGBColorSpace;
        pTex.minFilter = THREE.LinearFilter;
        pTex.magFilter = THREE.LinearFilter;
        pTex.generateMipmaps = false;

        aTex.colorSpace = THREE.NoColorSpace;
        aTex.minFilter = THREE.LinearFilter;
        aTex.magFilter = THREE.LinearFilter;
        aTex.generateMipmaps = false;

        loadedPlate = pTex;
        loadedAux = aTex;
        setTextures({ plate: pTex, aux: aTex });
        continueRender(handle);
      })
      .catch((err) => {
        console.error(`[PainterlyShaderScene] Failed to load textures for ${scene.key}:`, err);
        continueRender(handle);
      });

    return () => {
      cancelled = true;
      loadedPlate?.dispose();
      loadedAux?.dispose();
    };
  }, [scene.key]);

  // SwiftShader performance rule: 0.5x internal ThreeCanvas resolution scaled 2x via wrapper div
  const glW = Math.round(width * 0.5);
  const glH = Math.round(height * 0.5);

  // Subtle illuminated gold hairline flourish via @remotion/paths (closed-loop smooth fade)
  const flourishPath = "M 160 0 Q 270 -8 380 0 Q 490 8 600 0";
  const flourishEvolve = evolvePath(
    0.5 - 0.5 * Math.cos(cycle),
    flourishPath
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#14110E", overflow: "hidden" }}>
      <div
        style={{
          width: glW,
          height: glH,
          transformOrigin: "0 0",
          transform: "scale(2)",
        }}
      >
        {textures && (
          <ThreeCanvas
            width={glW}
            height={glH}
            orthographic
            dpr={1}
            camera={{ position: [0, 0, 1], zoom: 1 }}
            gl={{ antialias: false, preserveDrawingBuffer: true }}
          >
            <ShaderQuad
              plateTex={textures.plate}
              auxTex={textures.aux}
              scene={scene}
              cycle={cycle}
              flicker={flicker}
              glWidth={glW}
              glHeight={glH}
            />
          </ThreeCanvas>
        )}
      </div>

      {/* Optional crisp vector overlay inside shared YT Shorts + IG Reels safe zone */}
      {showOverlay && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            paddingTop: `${height * 0.18}px`,
            paddingBottom: `${height * 0.28}px`,
            paddingLeft: `${width * 0.09}px`,
            paddingRight: `${width * 0.18}px`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start",
          }}
        >
          <div
            style={{
              fontFamily: "Georgia, 'EB Garamond', serif",
              fontSize: Math.round(width * 0.052),
              lineHeight: 1.28,
              color: "#FAF5EB",
              textShadow: "0 2px 18px rgba(15, 11, 8, 0.65)",
              letterSpacing: "0.01em",
            }}
          >
            {hookLine ?? scene.defaultHabitTitle ?? scene.title}
          </div>
          <svg
            width={width * 0.7}
            height={28}
            viewBox="140 -16 480 32"
            style={{ marginTop: 14, opacity: 0.48 }}
          >
            <path
              d={flourishPath}
              fill="none"
              stroke={goldAccentHex}
              strokeWidth={1.35}
              strokeLinecap="round"
              strokeDasharray={flourishEvolve.strokeDasharray}
              strokeDashoffset={flourishEvolve.strokeDashoffset}
            />
          </svg>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
