import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';

type AvatarProps = { name: string; photoUri?: string | null; size?: number };

/** Older profiles may hold an address that only worked on the phone that saved it, so those fall back to initials. */
const canLoad = (uri?: string | null): uri is string => Boolean(uri && /^(https?:|data:image\/)/.test(uri));

/** The name is always written next to it, so screen readers skip this. */
export function Avatar({ name, photoUri, size = 40 }: AvatarProps) {
  const { colors } = useAppTheme();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.raised }]}
    >
      {canLoad(photoUri) ? (
        <Image source={{ uri: photoUri }} style={styles.image} />
      ) : (
        <Text style={{ color: colors.textPrimary, fontSize: Math.max(12, Math.round(size * 0.35)), fontWeight: '600' }}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
