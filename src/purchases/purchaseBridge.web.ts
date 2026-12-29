import type { ArtPackPersistedState, PurchaseBridge } from './types';

function readStorage(storageKey: string): ArtPackPersistedState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ArtPackPersistedState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      activePackId:
        typeof parsed.activePackId === 'string' ? parsed.activePackId : 'core',
      unlockedPackIds: Array.isArray(parsed.unlockedPackIds)
        ? parsed.unlockedPackIds.filter((x): x is string => typeof x === 'string')
        : ['core'],
      hasAllSeasonsPass: Boolean(parsed.hasAllSeasonsPass),
    };
  } catch {
    return null;
  }
}

function writeStorage(storageKey: string, state: ArtPackPersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore private browsing or storage quota errors.
  }
}

/**
 * Web preview bridge: persists unlocked & active seasonal art packs in localStorage
 * so users can preview and experience seasonal atmosphere switching live on web.
 * Native iOS uses Apple StoreKit / RevenueCat via purchaseBridge.native.ts.
 */
export const purchaseBridge: PurchaseBridge = {
  isNativeStoreAvailable: false,
  loadState: readStorage,
  saveState: writeStorage,
  async purchasePack(_productId, _packId) {
    return {
      status: 'unlocked',
      message: 'Seasonal art pack unlocked in web preview.',
    };
  },
  async purchaseAllSeasons(_productId) {
    return {
      status: 'unlocked',
      message: 'All-Seasons Pass unlocked in web preview.',
    };
  },
  async restorePurchases() {
    return {
      restoredPackIds: [],
      hasAllSeasonsPass: false,
      message: 'Purchases sync automatically through your Apple ID on the iOS app.',
    };
  },
};
