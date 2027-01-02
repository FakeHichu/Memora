import * as ImagePicker from 'expo-image-picker';

const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };

/** Returns the chosen photo's address, or null if the person backed out. */
export async function pickPhoto(source: 'camera' | 'library', square = false): Promise<string | null> {
  const settings = square ? { ...options, allowsEditing: true, aspect: [1, 1] as [number, number] } : options;
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error('Allow camera access in your settings to take a photo.');
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(settings)
      : await ImagePicker.launchImageLibraryAsync(settings);
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}
