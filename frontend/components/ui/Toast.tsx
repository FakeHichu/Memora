import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, SlideInDown } from 'react-native-reanimated';
import { Cat } from '@/components/cat/Cat';
import { layout, radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { haptics } from '@/lib/haptics';
import { useStyles } from '@/providers/ThemeProvider';

type Toast = { id: number; message: string; isError: boolean };
type ShowToast = (message: string, kind?: 'info' | 'error') => void;

const ToastContext = createContext<ShowToast>(() => undefined);

export function ToastProvider({ children }: React.PropsWithChildren) {
  const styles = useStyles(createStyles);
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback<ShowToast>((message, kind) => {
    if (kind === 'error') haptics.error();
    setToast({ id: Date.now(), message, isError: kind === 'error' });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.isError ? 5000 : 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <View style={styles.area} pointerEvents="none">
          <Animated.View
            key={toast.id}
            entering={SlideInDown.springify().damping(18).mass(1)}
            exiting={FadeOut.duration(150)}
            style={[styles.toast, toast.isError && styles.error]}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
          >
            <Cat mood={toast.isError ? 'sad' : 'happy'} size={44} />
            <Text style={styles.message}>{toast.message}</Text>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    area: {
      position: 'absolute',
      left: layout.gutter,
      right: layout.gutter,
      bottom: layout.tabBar + spacing.xxl,
      alignItems: 'center',
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      maxWidth: layout.maxWidth,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.raised,
    },
    error: { borderColor: colors.error },
    message: { ...typography.small, flexShrink: 1, color: colors.textPrimary },
  });
