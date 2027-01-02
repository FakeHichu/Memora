import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { themes, type ThemeColors, type ThemeMode } from '@/constants/theme';

const STORAGE_KEY = 'memora_theme_mode';

type ThemeValue = { mode: ThemeMode; colors: ThemeColors; setMode: (mode: ThemeMode) => void };

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const [mode, setModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'light' || stored === 'dark') setModeState(stored);
      })
      .catch(() => undefined);
  }, []);

  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      colors: themes[mode],
      setMode: (next) => {
        setModeState(next);
        AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
      },
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme must be used inside ThemeProvider.');
  return value;
}

/** Builds a stylesheet from the active theme and rebuilds it only when the theme changes. */
export function useStyles<T>(create: (colors: ThemeColors) => T): T {
  const { colors } = useAppTheme();
  return useMemo(() => create(colors), [create, colors]);
}
