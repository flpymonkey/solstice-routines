export interface PurchaseResult {
  status: 'unlocked' | 'cancelled' | 'error';
  message?: string;
}

export interface ArtPackPersistedState {
  activePackId: string;
  unlockedPackIds: string[];
  hasAllSeasonsPass: boolean;
}

export interface PurchaseBridge {
  readonly isNativeStoreAvailable: boolean;
  loadState: (storageKey: string) => ArtPackPersistedState | null;
  saveState: (storageKey: string, state: ArtPackPersistedState) => void;
  purchasePack: (productId: string, packId: string) => Promise<PurchaseResult>;
  purchaseAllSeasons: (productId: string) => Promise<PurchaseResult>;
  restorePurchases: () => Promise<{
    restoredPackIds: string[];
    hasAllSeasonsPass: boolean;
    message: string;
  }>;
}
