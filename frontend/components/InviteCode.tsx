import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { haptics } from '@/lib/haptics';
import { useStyles } from '@/providers/ThemeProvider';

export function InviteCode({ code, circleName }: { code: string; circleName: string }) {
  const styles = useStyles(createStyles);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    haptics.success();
    setCopied(true);
  };
  const share = () =>
    Share.share({ message: `Join ${circleName} on Memora with the code ${code}` }).catch(() => undefined);

  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <Text style={styles.label}>Invite code</Text>
        <Text style={styles.code} selectable>
          {code}
        </Text>
      </View>
      <Button title={copied ? 'Copied' : 'Copy'} variant="secondary" onPress={copy} />
      {Platform.OS !== 'web' && <Button title="Share" variant="secondary" onPress={share} />}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radius.card,
      backgroundColor: colors.card,
    },
    text: { flex: 1, minWidth: 0 },
    label: { ...typography.small, color: colors.textMuted },
    code: { ...typography.title, color: colors.textPrimary, letterSpacing: 1 },
  });
