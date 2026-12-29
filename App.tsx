import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BrandProvider } from './src/brand';
import { TodayScreen } from './src/screens/TodayScreen';
import { MorningShieldProvider } from './src/shield';
import { RoutineProvider, useRoutines } from './src/state/RoutineContext';
import { ThemeProvider, useTheme } from './src/theme';

function AppContent(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar style={theme.statusBarStyle} />
      <TodayScreen />
    </>
  );
}

function ThemedShell(): React.ReactElement {
  const { activePeriod, setActivePeriod } = useRoutines();

  return (
    <ThemeProvider period={activePeriod} onPeriodChange={setActivePeriod}>
      <AppContent />
    </ThemeProvider>
  );
}

export default function App(): React.ReactElement {
  return (
    <SafeAreaProvider>
      <BrandProvider>
        <RoutineProvider>
          <MorningShieldProvider>
            <ThemedShell />
          </MorningShieldProvider>
        </RoutineProvider>
      </BrandProvider>
    </SafeAreaProvider>
  );
}
