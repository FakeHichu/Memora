import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import type { Memory } from '@/lib/memories';

/** Photos kept on this device, used when nobody is signed in or no circle is chosen. */
const STORAGE_KEY = 'memora.posts.v1';
const LEGACY_KEY = 'camera-app.posts.v1';

type Stored = { id: string; uri: string; caption: string; createdAt: string; isArchived?: boolean };

const photosDirectory = Platform.OS === 'web' ? null : new Directory(Paths.document, 'memora-photos');

async function read(): Promise<Stored[]> {
  const saved = (await AsyncStorage.getItem(STORAGE_KEY)) ?? (await AsyncStorage.getItem(LEGACY_KEY));
  if (!saved) return [];
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const write = (posts: Stored[]) => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(posts));

export async function getLocalMemories(): Promise<Memory[]> {
  return (await read())
    .filter((post) => !post.isArchived)
    .map(({ id, uri, caption, createdAt }) => ({
      id, uri, caption, createdAt, hearts: 0, hearted: false, comments: 0, isLocal: true,
    }));
}

export async function saveLocalMemory(uri: string, caption: string): Promise<void> {
  const id = `${Date.now()}`;
  const image = await manipulateAsync(uri, [{ resize: { width: 1280 } }], {
    compress: 0.8,
    format: SaveFormat.JPEG,
    base64: Platform.OS === 'web',
  });

  let storedUri = `data:image/jpeg;base64,${image.base64}`;
  if (photosDirectory) {
    if (!photosDirectory.exists) photosDirectory.create({ intermediates: true, idempotent: true });
    const destination = new File(photosDirectory, `${id}.jpg`);
    await new File(image.uri).copy(destination);
    storedUri = destination.uri;
  }
  await write([{ id, uri: storedUri, caption, createdAt: new Date().toISOString() }, ...(await read())]);
}

export async function updateLocalCaption(id: string, caption: string): Promise<void> {
  await write((await read()).map((post) => (post.id === id ? { ...post, caption } : post)));
}

export async function deleteLocalMemory(id: string): Promise<void> {
  const posts = await read();
  const target = posts.find((post) => post.id === id);
  await write(posts.filter((post) => post.id !== id));
  if (Platform.OS === 'web' || !target) return;
  try {
    const file = new File(target.uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('The memory was removed but its photo file was not:', error);
  }
}
