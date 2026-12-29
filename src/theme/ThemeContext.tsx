import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useBrand } from '../brand';
import {
  type CircadianTheme,
  getCurrentTimePeriod,
  getTheme,
  type TimePeriod,
} from './tokens';

export interface ThemeContextValue {
  period: TimePeriod;
  theme: CircadianTheme;
  setPeriod: (period: TimePeriod) => void;
}

const defaultPeriod: TimePeriod = 'morning';

const ThemeContext = createContext<ThemeContextValue>({
  period: defaultPeriod,
  theme: getTheme(defaultPeriod),
  setPeriod: () => {},
});

export interface ThemeProviderProps {
  children: React.ReactNode;
  /** Controlled active period (optional). When omitted, ThemeProvider manages period internally. */
  period?: TimePeriod;
  /** Initial period when uncontrolled. Defaults to current circadian hour. */
  initialPeriod?: TimePeriod;
  /** Callback fired when setPeriod is invoked. */
  onPeriodChange?: (period: TimePeriod) => void;
}

export function ThemeProvider({
  children,
  period: controlledPeriod,
  initialPeriod,
  onPeriodChange,
}: ThemeProviderProps): React.ReactElement {
  const brand = useBrand();
  const [uncontrolledPeriod, setUncontrolledPeriod] = useState<TimePeriod>(
    () => initialPeriod ?? getCurrentTimePeriod()
  );

  const activePeriod = controlledPeriod ?? uncontrolledPeriod;

  const setPeriod = useCallback(
    (nextPeriod: TimePeriod) => {
      if (controlledPeriod === undefined) {
        setUncontrolledPeriod(nextPeriod);
      }
      onPeriodChange?.(nextPeriod);
    },
    [controlledPeriod, onPeriodChange]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      period: activePeriod,
      theme: brand.themes[activePeriod] ?? getTheme(activePeriod),
      setPeriod,
    }),
    [activePeriod, brand.themes, setPeriod]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
