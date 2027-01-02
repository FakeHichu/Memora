import { Alert, Platform } from 'react-native';

type Options = { title: string; message: string; action: string };

/** Asks before something that cannot be undone. Alert does nothing on web, so web uses the browser's own dialog. */
export function confirm({ title, message, action }: Options): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
