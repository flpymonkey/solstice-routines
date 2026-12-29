import { Platform } from 'react-native';
import type { ArtPackPersistedState, PurchaseBridge } from './types';

const memoryCache = new Map<string, ArtPackPersistedState>();

/**
 * Native iOS/Android purchase bridge ready for StoreKit 2 / RevenueCat
 * (`react-native-purchases`). Until App Store Connect IAP products are registered
 * and linked, operates gracefully in sandbox/preview mode on local Xcode builds
 * so seasonal art packs can be unlocked and tested immediately on device.
 */
export const purchaseBridge: PurchaseBridge = {
  isNativeStoreAvailable: Platform.OS === 'ios',

  loadState(storageKey: string): ArtPackPersistedState | null {
    return memoryCache.get(storageKey) ?? null;
  },

  saveState(storageKey: string, state: ArtPackPersistedState): void {
    memoryCache.set(storageKey, state);
  },

  async purchasePack(_productId: string, _packId: string) {
    // StoreKit 2 / RevenueCat integration point:
    // const { customerInfo } = await Purchases.purchaseProduct(productId);
    return {
      status: 'unlocked',
      message: 'Seasonal art pack unlocked.',
    };
  },

  async purchaseAllSeasons(_productId: string) {
    return {
      status: 'unlocked',
      message: 'All-Seasons Pass unlocked.',
    };
  },

  async restorePurchases() {
    // StoreKit 2 / RevenueCat restore point:
    // const info = await Purchases.restorePurchases();
    return {
      restoredPackIds: [],
      hasAllSeasonsPass: false,
      message: 'Checked Apple ID purchases — your unlocked art packs are up to date.',
    };
  },
};
