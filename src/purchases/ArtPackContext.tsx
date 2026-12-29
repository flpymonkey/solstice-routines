import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  type ArtPackDefinition,
  type BrandSceneDescriptor,
  type BrandSceneMediaAsset,
  useBrand,
} from '../brand';
import type { CircadianTheme, TimePeriod } from '../theme/tokens';
import type { HabitIconKey } from '../types/routine';
import { purchaseBridge } from './purchaseBridge';
import type { ArtPackPersistedState } from './types';

export interface ArtPackContextValue {
  packs: readonly ArtPackDefinition[];
  activePack: ArtPackDefinition;
  activePackId: string;
  unlockedPackIds: readonly string[];
  hasAllSeasonsPass: boolean;
  isNativeStoreAvailable: boolean;
  busyPackId: string | null;
  noticeMessage: string | null;
  isPackUnlocked: (packId: string) => boolean;
  selectPack: (packId: string) => void;
  unlockPack: (packId: string) => Promise<boolean>;
  unlockAllSeasonsPass: () => Promise<boolean>;
  restorePurchases: () => Promise<void>;
  dismissNotice: () => void;
  getEffectiveScene: (key: HabitIconKey) => BrandSceneDescriptor;
  getEffectiveSceneMedia: (key: HabitIconKey) => BrandSceneMediaAsset;
  getPackPreviewMedia: (
    packId: string,
    key: HabitIconKey
  ) => BrandSceneMediaAsset;
  effectiveThemes: Record<TimePeriod, CircadianTheme>;
}

const ArtPackContext = createContext<ArtPackContextValue | null>(null);

export function ArtPackProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const brand = useBrand();
  const storageKey = `${brand.meta.id}:art_packs_v1`;

  const [state, setState] = useState<ArtPackPersistedState>(() => {
    const saved = purchaseBridge.loadState(storageKey);
    const defaultUnlocked = brand.artPacks
      .filter((p) => p.tier === 'free')
      .map((p) => p.id);
    if (!saved) {
      return {
        activePackId: defaultUnlocked[0] ?? 'core',
        unlockedPackIds: defaultUnlocked.length > 0 ? defaultUnlocked : ['core'],
        hasAllSeasonsPass: false,
      };
    }
    const mergedUnlocked = Array.from(
      new Set([...defaultUnlocked, ...saved.unlockedPackIds])
    );
    const validActive = brand.artPacks.some(
      (p) =>
        p.id === saved.activePackId &&
        p.available &&
        (p.tier === 'free' ||
          saved.hasAllSeasonsPass ||
          mergedUnlocked.includes(p.id))
    )
      ? saved.activePackId
      : defaultUnlocked[0] ?? 'core';

    return {
      activePackId: validActive,
      unlockedPackIds: mergedUnlocked,
      hasAllSeasonsPass: saved.hasAllSeasonsPass,
    };
  });

  const [busyPackId, setBusyPackId] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const persist = useCallback(
    (next: ArtPackPersistedState) => {
      setState(next);
      purchaseBridge.saveState(storageKey, next);
    },
    [storageKey]
  );

  const isPackUnlocked = useCallback(
    (packId: string): boolean => {
      const pack = brand.artPacks.find((p) => p.id === packId);
      if (!pack) return false;
      if (pack.tier === 'free') return true;
      return state.hasAllSeasonsPass || state.unlockedPackIds.includes(packId);
    },
    [brand.artPacks, state.hasAllSeasonsPass, state.unlockedPackIds]
  );

  const activePack = useMemo<ArtPackDefinition>(() => {
    const found = brand.artPacks.find((p) => p.id === state.activePackId);
    return found ?? brand.artPacks[0];
  }, [brand.artPacks, state.activePackId]);

  const selectPack = useCallback(
    (packId: string) => {
      const pack = brand.artPacks.find((p) => p.id === packId);
      if (!pack || !pack.available) return;
      if (!isPackUnlocked(packId)) return;
      setNoticeMessage(null);
      persist({
        ...state,
        activePackId: packId,
      });
    },
    [brand.artPacks, isPackUnlocked, persist, state]
  );

  const unlockPack = useCallback(
    async (packId: string): Promise<boolean> => {
      const pack = brand.artPacks.find((p) => p.id === packId);
      if (!pack || !pack.available) return false;
      if (isPackUnlocked(packId)) {
        selectPack(packId);
        return true;
      }

      setBusyPackId(packId);
      setNoticeMessage(null);
      try {
        const res = await purchaseBridge.purchasePack(
          pack.iapProductId ?? `${brand.meta.bundleIdentifier}.pack.${pack.id}`,
          pack.id
        );
        if (res.status === 'unlocked') {
          const nextUnlocked = Array.from(
            new Set([...state.unlockedPackIds, pack.id])
          );
          persist({
            ...state,
            unlockedPackIds: nextUnlocked,
            activePackId: pack.id,
          });
          setNoticeMessage(`${pack.title} is now active across your routines.`);
          return true;
        }
        if (res.message) {
          setNoticeMessage(res.message);
        }
        return false;
      } finally {
        setBusyPackId(null);
      }
    },
    [brand.artPacks, brand.meta.bundleIdentifier, isPackUnlocked, persist, selectPack, state]
  );

  const unlockAllSeasonsPass = useCallback(async (): Promise<boolean> => {
    setBusyPackId(brand.allSeasonsPass.id);
    setNoticeMessage(null);
    try {
      const res = await purchaseBridge.purchaseAllSeasons(
        brand.allSeasonsPass.iapProductId
      );
      if (res.status === 'unlocked') {
        const availablePaidIds = brand.artPacks
          .filter((p) => p.available)
          .map((p) => p.id);
        const firstSeasonal = brand.artPacks.find(
          (p) => p.tier === 'paid' && p.available
        );
        persist({
          activePackId: firstSeasonal?.id ?? state.activePackId,
          unlockedPackIds: Array.from(
            new Set([...state.unlockedPackIds, ...availablePaidIds])
          ),
          hasAllSeasonsPass: true,
        });
        setNoticeMessage(
          `${brand.allSeasonsPass.title} unlocked — every current and future seasonal pack is yours.`
        );
        return true;
      }
      if (res.message) {
        setNoticeMessage(res.message);
      }
      return false;
    } finally {
      setBusyPackId(null);
    }
  }, [brand.allSeasonsPass, brand.artPacks, persist, state]);

  const restorePurchases = useCallback(async () => {
    setBusyPackId('restore');
    setNoticeMessage(null);
    try {
      const res = await purchaseBridge.restorePurchases();
      if (res.restoredPackIds.length > 0 || res.hasAllSeasonsPass) {
        persist({
          ...state,
          unlockedPackIds: Array.from(
            new Set([...state.unlockedPackIds, ...res.restoredPackIds])
          ),
          hasAllSeasonsPass: state.hasAllSeasonsPass || res.hasAllSeasonsPass,
        });
      }
      setNoticeMessage(res.message);
    } finally {
      setBusyPackId(null);
    }
  }, [persist, state]);

  const dismissNotice = useCallback(() => {
    setNoticeMessage(null);
  }, []);

  const getEffectiveScene = useCallback(
    (key: HabitIconKey): BrandSceneDescriptor => {
      const fromPack = activePack?.scenes[key];
      if (fromPack) return fromPack;
      const fromBrand = brand.scenes[key];
      if (fromBrand) return fromBrand;
      const fallbackKey = brand.iconKeys[0] ?? 'sun';
      return (
        brand.scenes[fallbackKey] ?? {
          key,
          title: 'Quiet Sanctuary',
          atmosphere: 'Gentle painterly light',
          webVideoUri: `/scenes/${key}.mp4`,
          webPosterUri: `/scenes/${key}.webp`,
        }
      );
    },
    [activePack, brand]
  );

  const getEffectiveSceneMedia = useCallback(
    (key: HabitIconKey): BrandSceneMediaAsset => {
      const fromPack = activePack?.getSceneMedia?.(key);
      if (fromPack) return fromPack;
      return brand.getSceneMedia(key);
    },
    [activePack, brand]
  );

  const getPackPreviewMedia = useCallback(
    (packId: string, key: HabitIconKey): BrandSceneMediaAsset => {
      const pack = brand.artPacks.find((p) => p.id === packId);
      const fromPack = pack?.getSceneMedia?.(key);
      if (fromPack) return fromPack;
      return brand.getSceneMedia(key);
    },
    [brand]
  );

  const effectiveThemes = useMemo<Record<TimePeriod, CircadianTheme>>(() => {
    const overrides = activePack?.themeOverrides;
    if (!overrides) return brand.themes;
    const mergePeriod = (period: TimePeriod): CircadianTheme => {
      const base = brand.themes[period];
      const patch = overrides[period];
      if (!patch) return base;
      return {
        ...base,
        colors: {
          ...base.colors,
          ...patch,
        },
      };
    };
    return {
      morning: mergePeriod('morning'),
      afternoon: mergePeriod('afternoon'),
      evening: mergePeriod('evening'),
    };
  }, [activePack, brand.themes]);

  const value = useMemo<ArtPackContextValue>(
    () => ({
      packs: brand.artPacks,
      activePack,
      activePackId: activePack?.id ?? 'core',
      unlockedPackIds: state.unlockedPackIds,
      hasAllSeasonsPass: state.hasAllSeasonsPass,
      isNativeStoreAvailable: purchaseBridge.isNativeStoreAvailable,
      busyPackId,
      noticeMessage,
      isPackUnlocked,
      selectPack,
      unlockPack,
      unlockAllSeasonsPass,
      restorePurchases,
      dismissNotice,
      getEffectiveScene,
      getEffectiveSceneMedia,
      getPackPreviewMedia,
      effectiveThemes,
    }),
    [
      brand.artPacks,
      activePack,
      state.unlockedPackIds,
      state.hasAllSeasonsPass,
      busyPackId,
      noticeMessage,
      isPackUnlocked,
      selectPack,
      unlockPack,
      unlockAllSeasonsPass,
      restorePurchases,
      dismissNotice,
      getEffectiveScene,
      getEffectiveSceneMedia,
      getPackPreviewMedia,
      effectiveThemes,
    ]
  );

  return (
    <ArtPackContext.Provider value={value}>{children}</ArtPackContext.Provider>
  );
}

export function useArtPacks(): ArtPackContextValue {
  const ctx = useContext(ArtPackContext);
  if (!ctx) {
    throw new Error('useArtPacks must be used within an ArtPackProvider');
  }
  return ctx;
}
