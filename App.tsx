import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TodayScreen } from './src/screens/TodayScreen';
import { RoutineProvider, useRoutines } from './src/state/RoutineContext';
import { ThemeProvider, useTheme } from './src/theme';

function SolsticeContent(): React.ReactElement {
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
      <SolsticeContent />
    </ThemeProvider>
  );
}

export default function App(): React.ReactElement {
  return (
    <SafeAreaProvider>
      <RoutineProvider>
        <ThemedShell />
      </RoutineProvider>
    </SafeAreaProvider>
  );
}
