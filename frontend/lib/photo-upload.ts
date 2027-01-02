import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { api, errorMessage } from '@/lib/api';
import { supabase } from '@/lib/supabase/client';

const BUCKET = 'class-photos';

export type PostMemoryResult = { ok: true; postId: string } | { ok: false; message: string };

const fail = (message: string): PostMemoryResult => ({ ok: false, message });

/** The bucket only accepts JPEG, so every photo is converted and resized first. */
const toJpeg = (uri: string, base64 = false) =>
  manipulateAsync(uri, [{ resize: { width: 1080 } }], { compress: 0.85, format: SaveFormat.JPEG, base64 });

/** Uploads straight to storage, or through the API if that fails. Returns the stored path. */
async function uploadPhoto(localUri: string, classId: string, userId: string): Promise<string> {
  try {
    const { uri } = await toJpeg(localUri);
    const bytes = await (await fetch(uri)).arrayBuffer();
    const { data, error } = await supabase!.storage
      .from(BUCKET)
      .upload(`${classId}/${userId}/${Date.now()}.jpg`, bytes, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    return data.path;
  } catch (error) {
    console.warn('Direct upload failed, trying the API:', errorMessage(error));
  }

  const { base64 } = await toJpeg(localUri, true);
  const { photoPath } = await api<{ photoPath: string }>('/posts/upload', {
    method: 'POST',
    body: { classId, base64, contentType: 'image/jpeg' },
    timeoutMs: 20_000,
  });
  if (!photoPath) throw new Error('The photo did not upload. Try again.');
  return photoPath;
}

/** Saves the post record. A second photo on the same day replaces the first. */
async function savePost(classId: string, userId: string, photoPath: string, caption: string | null) {
  const posts = () => supabase!.from('daily_posts');
  const postDate = new Date().toISOString().slice(0, 10);
  try {
    const { data: existing, error: findError } = await posts()
      .select('id')
      .eq('class_id', classId)
      .eq('user_id', userId)
      .eq('post_date', postDate)
      .is('deleted_at', null)
      .maybeSingle();
    if (findError) throw findError;

    const { data, error } = existing
      ? await posts()
          .update({ photo_path: photoPath, caption, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .select('id')
          .single()
      : await posts()
          .insert({ class_id: classId, user_id: userId, photo_path: photoPath, post_date: postDate, caption })
          .select('id')
          .single();
    if (error) throw error;
    return data.id as string;
  } catch (error) {
    console.warn('Direct save failed, trying the API:', errorMessage(error));
  }

  const { post } = await api<{ post: { id: string } }>('/posts', {
    method: 'POST',
    body: { classId, photoPath, caption: caption ?? undefined },
  });
  return post.id;
}

/** Keeps photos without a post from piling up in storage. */
async function cleanupUploadedObject(photoPath: string) {
  const { error } = await supabase!.storage.from(BUCKET).remove([photoPath]);
  if (error) console.warn('Could not remove the unused photo:', photoPath, error.message);
}

/**
 * Shares a photo with a circle. Succeeds only when both the photo and its post are
 * saved, and removes the uploaded photo if the post could not be.
 */
export async function postMemoryToCircle(
  classId: string,
  localUri: string,
  caption: string,
): Promise<PostMemoryResult> {
  if (!supabase) return fail('Memora is not connected to a server yet.');
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return fail('Please sign in to share photos with your circle.');

  const { data: membership, error: memberError } = await supabase
    .from('class_members')
    .select('id')
    .eq('class_id', classId)
    .eq('user_id', userId)
    .maybeSingle();
  if (!memberError && !membership) return fail('You must be a member of this circle to upload photos.');

  let photoPath: string;
  try {
    photoPath = await uploadPhoto(localUri, classId, userId);
  } catch (error) {
    return fail(errorMessage(error));
  }

  try {
    return { ok: true, postId: await savePost(classId, userId, photoPath, caption.trim() || null) };
  } catch (error) {
    await cleanupUploadedObject(photoPath);
    return fail(errorMessage(error));
  }
}
