import type { RoutinePeriod, ScripturePassage } from '../../src/types/routine';

export const SELAH_DAILY_VERSES: Record<RoutinePeriod, readonly ScripturePassage[]> = {
  morning: [
    {
      reference: 'Lamentations 3:22–23',
      text: 'The steadfast love of the LORD never ceases; His mercies never come to an end; they are new every morning.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 143:8',
      text: 'Let me hear Your loving devotion in the morning, for I have put my trust in You. Teach me the way I should walk.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 5:3',
      text: 'In the morning, O LORD, You hear my voice; at daybreak I lay my plea before You and wait in expectation.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 118:24',
      text: 'This is the day that the LORD has made; we will rejoice and be glad in it.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 90:14',
      text: 'Satisfy us in the morning with Your loving devotion, that we may sing for joy and be glad all our days.',
      translation: 'BSB',
    },
    {
      reference: 'Isaiah 26:3',
      text: 'You will keep in perfect peace the steadfast of mind, because he trusts in You.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 119:105',
      text: 'Your word is a lamp to my feet and a light to my path.',
      translation: 'BSB',
    },
  ],
  afternoon: [
    {
      reference: 'Psalm 46:10',
      text: 'Be still and know that I am God.',
      translation: 'BSB',
    },
    {
      reference: '1 Peter 5:7',
      text: 'Cast all your anxiety on Him, because He cares for you.',
      translation: 'BSB',
    },
    {
      reference: 'Philippians 4:6–7',
      text: 'Be anxious for nothing, but in everything, by prayer and petition, with thanksgiving, present your requests to God.',
      translation: 'BSB',
    },
    {
      reference: 'John 15:4',
      text: 'Remain in Me, and I will remain in you. Just as no branch can bear fruit by itself unless it remains in the vine.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 19:1',
      text: 'The heavens declare the glory of God; the skies proclaim the work of His hands.',
      translation: 'BSB',
    },
    {
      reference: 'Proverbs 16:3',
      text: 'Commit your works to the LORD, and your plans will be achieved.',
      translation: 'BSB',
    },
    {
      reference: 'Isaiah 40:31',
      text: 'Those who wait upon the LORD will renew their strength; they will mount up with wings like eagles.',
      translation: 'BSB',
    },
  ],
  evening: [
    {
      reference: 'Psalm 4:8',
      text: 'I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.',
      translation: 'BSB',
    },
    {
      reference: 'Matthew 11:28',
      text: 'Come to Me, all you who are weary and burdened, and I will give you rest.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 23:2–3',
      text: 'He makes me lie down in green pastures; He leads me beside quiet waters. He restores my soul.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 121:3–4',
      text: 'He who watches over you will not slumber; indeed, He who watches over Israel neither slumbers nor sleeps.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 139:23',
      text: 'Search me, O God, and know my heart; test me and know my anxious thoughts.',
      translation: 'BSB',
    },
    {
      reference: 'Psalm 63:6',
      text: 'When I remember You on my bed, I think of You through the watches of the night.',
      translation: 'BSB',
    },
    {
      reference: 'Proverbs 3:24',
      text: 'When you lie down, you will not be afraid; when you rest, your sleep will be sweet.',
      translation: 'BSB',
    },
  ],
};

export const SELAH_VERSE_LIBRARY: readonly ScripturePassage[] = [
  ...SELAH_DAILY_VERSES.morning,
  ...SELAH_DAILY_VERSES.afternoon,
  ...SELAH_DAILY_VERSES.evening,
];

function hashDateKey(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getSelahDailyVerse(
  dateKey: string,
  period: RoutinePeriod
): ScripturePassage {
  const pool = SELAH_DAILY_VERSES[period];
  const idx = hashDateKey(`${dateKey}:${period}`) % pool.length;
  return pool[idx];
}
