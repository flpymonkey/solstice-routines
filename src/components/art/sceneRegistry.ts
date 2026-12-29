import { HABIT_ICON_KEYS, type HabitIconKey } from './HabitIcon';
import { getSceneMedia, type SceneMediaAsset } from './sceneMedia';

export interface SceneDescriptor {
  key: HabitIconKey;
  title: string;
  atmosphere: string;
  webVideoUri: string;
  webPosterUri: string;
}

export const SCENE_KEYS: readonly HabitIconKey[] = HABIT_ICON_KEYS;

export const SCENE_REGISTRY: Record<HabitIconKey, SceneDescriptor> = {
  water: {
    key: 'water',
    title: 'Sunlit Carafe',
    atmosphere: 'Warm morning light across clear water ripples',
    webVideoUri: '/scenes/water.mp4',
    webPosterUri: '/scenes/water.webp',
  },
  stretch: {
    key: 'stretch',
    title: 'Dawn Terrace Arch',
    atmosphere: 'First apricot light beneath a stone terrace arch',
    webVideoUri: '/scenes/stretch.mp4',
    webPosterUri: '/scenes/stretch.webp',
  },
  breath: {
    key: 'breath',
    title: 'Rose-Gold Valley',
    atmosphere: 'Unhurried clouds drifting over warm dawn ridges',
    webVideoUri: '/scenes/breath.mp4',
    webPosterUri: '/scenes/breath.webp',
  },
  sun: {
    key: 'sun',
    title: 'Morning Oak Table',
    atmosphere: 'Soft sunlit panes glowing across warm timber',
    webVideoUri: '/scenes/sun.mp4',
    webPosterUri: '/scenes/sun.webp',
  },
  walk: {
    key: 'walk',
    title: 'Cypress Garden Path',
    atmosphere: 'A quiet winding stone path through sunlit cypress',
    webVideoUri: '/scenes/walk.mp4',
    webPosterUri: '/scenes/walk.webp',
  },
  tea: {
    key: 'tea',
    title: 'Steaming Cedar Cup',
    atmosphere: 'Delicate herbal steam rising in afternoon light',
    webVideoUri: '/scenes/tea.mp4',
    webPosterUri: '/scenes/tea.webp',
  },
  leaf: {
    key: 'leaf',
    title: 'Courtyard Olive Boughs',
    atmosphere: 'Gentle eucalyptus and olive leaves swaying in breeze',
    webVideoUri: '/scenes/leaf.mp4',
    webPosterUri: '/scenes/leaf.webp',
  },
  sparkle: {
    key: 'sparkle',
    title: 'Still Limestone Basin',
    atmosphere: 'Quiet sunlit water reflections in serene stillness',
    webVideoUri: '/scenes/sparkle.mp4',
    webPosterUri: '/scenes/sparkle.webp',
  },
  moon: {
    key: 'moon',
    title: 'Crescent Harbor Rail',
    atmosphere: 'Pearl moonlight shimmering across twilight waters',
    webVideoUri: '/scenes/moon.mp4',
    webPosterUri: '/scenes/moon.webp',
  },
  journal: {
    key: 'journal',
    title: 'Candlelit Walnut Desk',
    atmosphere: 'Warm amber candlelight over open evening pages',
    webVideoUri: '/scenes/journal.mp4',
    webPosterUri: '/scenes/journal.webp',
  },
  book: {
    key: 'book',
    title: 'Rain-Misty Reading Nook',
    atmosphere: 'Soft evening raindrops glowing against a cozy window',
    webVideoUri: '/scenes/book.mp4',
    webPosterUri: '/scenes/book.webp',
  },
  music: {
    key: 'music',
    title: 'Starlit Harbor Terrace',
    atmosphere: 'Distant golden lanterns resting under velvet stars',
    webVideoUri: '/scenes/music.mp4',
    webPosterUri: '/scenes/music.webp',
  },
};

export function getSceneDescriptor(key: HabitIconKey): SceneDescriptor {
  return SCENE_REGISTRY[key];
}

export { getSceneMedia, type SceneMediaAsset };
