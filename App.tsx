import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BrandProvider } from './src/brand';
import { ArtPackProvider, useArtPacks } from './src/purchases';
import { TodayScreen } from './src/screens/TodayScreen';
import { ReminderProvider } from './src/reminders';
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
  const { effectiveThemes } = useArtPacks();

  return (
    <ThemeProvider
      period={activePeriod}
      themes={effectiveThemes}
      onPeriodChange={setActivePeriod}
    >
      <AppContent />
    </ThemeProvider>
  );
}

export default function App(): React.ReactElement {
  return (
    <SafeAreaProvider>
      <BrandProvider>
        <ArtPackProvider>
          <RoutineProvider>
            <ReminderProvider>
              <MorningShieldProvider>
                <ThemedShell />
              </MorningShieldProvider>
            </ReminderProvider>
          </RoutineProvider>
        </ArtPackProvider>
      </BrandProvider>
    </SafeAreaProvider>
  );
}
