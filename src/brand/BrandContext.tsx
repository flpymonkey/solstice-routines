import React, { createContext, useContext } from 'react';
import { brandConfig } from '@brand';
import { setActiveThemes } from '../theme/tokens';
import type { BrandConfig } from './types';

export const activeBrand: BrandConfig = brandConfig;

// Register the active flavor's palettes immediately so any non-hook getTheme()
// calls (e.g. modal transitions) resolve the active skin's exact palette.
setActiveThemes(activeBrand.themes);

const BrandContext = createContext<BrandConfig>(activeBrand);

export interface BrandProviderProps {
  brand?: BrandConfig;
  children: React.ReactNode;
}

export function BrandProvider({
  brand = activeBrand,
  children,
}: BrandProviderProps): React.ReactElement {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export function useBrand(): BrandConfig {
  return useContext(BrandContext);
}
