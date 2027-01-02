import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Small vibrations on phones. Nothing happens on web or on devices without the hardware. */
const play = (effect: () => Promise<void>) => {
  if (Platform.OS !== 'web') effect().catch(() => undefined);
};

export const haptics = {
  select: () => play(() => Haptics.selectionAsync()),
  tap: () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
