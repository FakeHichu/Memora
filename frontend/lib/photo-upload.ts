import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { supabase } from '@/lib/supabase/client';
import { getBackendUrl } from '@/lib/api-config';
import type { MemoryCategory } from '@/lib/photo-draft';

export { getBackendUrl };

const STORAGE_BUCKET = 'class-photos';
const SIGNED_URL_EXPIRY_SECONDS = 3600; // 1 hour

/**
 * Fetch with configurable timeout using AbortController.
 * Prevents OS TCP hang when backend is offline or unreachable from mobile device.
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 8000,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const len = clean.length;
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }
  const arrayLength = Math.floor((len * 3) / 4);
  const bytes = new Uint8Array(arrayLength);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const enc1 = lookup[clean.charCodeAt(i)];
    const enc2 = lookup[clean.charCodeAt(i + 1)];
    const enc3 = lookup[clean.charCodeAt(i + 2)];
    const enc4 = lookup[clean.charCodeAt(i + 3)];
    bytes[p++] = (enc1 << 2) | (enc2 >> 4);
    if (i + 2 < len) bytes[p++] = ((enc2 & 15) << 4) | (enc3 >> 2);
    if (i + 3 < len) bytes[p++] = ((enc3 & 3) << 6) | (enc4 & 63);
  }
  return bytes;
}

export interface StorageUploadResult {
  photoPath: string;
  downloadUrl?: string;
}

export interface UploadProgress {
  stage: 'processing' | 'uploading' | 'creating-post' | 'complete' | 'error';
  progress: number; // 0-100
  message: string;
}

export interface PostMemoryResult {
  ok: boolean;
  postId?: string;
  photoPath?: string;
  downloadUrl?: string;
  message?: string;
}

export interface UploadResult {
  success: boolean;
  photoPath?: string;
  downloadUrl?: string;
  postId?: string;
  error?: string;
}

export interface PostMemoryOptions {
  category?: MemoryCategory;
  title?: string;
  tags?: string[];
  location?: string;
  prompt?: string;
  onProgress?: (progress: UploadProgress) => void;
}

/**
 * Best-effort cleanup of an uploaded storage object if database persistence fails.
 */
async function cleanupUploadedObject(photoPath: string): Promise<void> {
  if (!supabase || !photoPath) return;
  try {
    const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([photoPath]);
    if (error) {
      console.warn('Orphaned storage object cleanup failed:', photoPath, error.message);
    }
  } catch (err) {
    console.warn(
      'Orphaned storage object cleanup threw:',
      photoPath,
      err instanceof Error ? err.message : String(err),
    );
  }
}

/**
 * Uploads an image to the private 'class-photos' bucket as JPEG
 * (matching database/migrations/003_daily_photo_storage_policies.sql).
 *
 * Returns null if both direct Supabase Storage upload and backend upload fail.
 */
export async function uploadCirclePhoto(
  localUri: string,
  classId: string,
  userId: string,
  accessToken: string,
): Promise<StorageUploadResult | null> {
  const timestamp = Date.now();
  const filePath = `${classId}/${userId}/${timestamp}.jpg`;
  const backendUrl = getBackendUrl();

  let manipulatedUri = localUri;
  let base64Fallback: string | undefined;

  // 1. Resize and compress as JPEG to match bucket allowed_mime_types
  try {
    const manipulated = await manipulateAsync(
      localUri,
      [{ resize: { width: 1080 } }],
      { compress: 0.85, format: SaveFormat.JPEG, base64: false },
    );
    manipulatedUri = manipulated.uri;
  } catch (err) {
    console.warn('Initial image manipulation failed, attempting fallback:', err);
    try {
      const manipulated = await manipulateAsync(
        localUri,
        [],
        { compress: 0.9, format: SaveFormat.JPEG, base64: false },
      );
      manipulatedUri = manipulated.uri;
    } catch {
      // Keep original URI as last resort for reading
    }
  }

  // 2. Read binary buffer
  let binaryBuffer: ArrayBuffer | Uint8Array | null = null;
  try {
    const fileRes = await fetch(manipulatedUri);
    binaryBuffer = await fileRes.arrayBuffer();
  } catch {
    try {
      const fallbackManip = await manipulateAsync(
        manipulatedUri,
        [],
        { compress: 0.85, format: SaveFormat.JPEG, base64: true },
      );
      if (fallbackManip.base64) {
        base64Fallback = fallbackManip.base64;
        binaryBuffer = base64ToUint8Array(fallbackManip.base64);
      }
    } catch {
      // Handled below
    }
  }

  // 3. Direct Supabase Storage upload (enforced by Storage RLS)
  if (supabase && binaryBuffer) {
    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, binaryBuffer, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (!error && data) {
        const uploadedPath = data.path || filePath;
        let downloadUrl: string | undefined;
        const { data: signedData } = await supabase.storage
          .from(STORAGE_BUCKET)
          .createSignedUrl(uploadedPath, SIGNED_URL_EXPIRY_SECONDS);
        if (signedData?.signedUrl) {
          downloadUrl = signedData.signedUrl;
        }
        return { photoPath: uploadedPath, downloadUrl };
      }

      console.warn('Supabase storage upload error:', error?.message ?? error);
    } catch (err) {
      console.warn('Direct Supabase upload failed, trying backend:', err);
    }
  }

  // 4. Fallback: authenticated backend upload (backend verifies class membership)
  if (base64Fallback || binaryBuffer) {
    try {
      let base64ToSend = base64Fallback;
      if (!base64ToSend) {
        const b64Res = await manipulateAsync(
          manipulatedUri,
          [],
          { compress: 0.85, format: SaveFormat.JPEG, base64: true },
        );
        base64ToSend = b64Res.base64;
      }

      if (base64ToSend) {
        const response = await fetchWithTimeout(
          `${backendUrl}/api/posts/upload`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              classId,
              base64: base64ToSend,
              contentType: 'image/jpeg',
            }),
          },
          10000,
        );

        if (response.ok) {
          const resJson = await response.json();
          if (resJson?.photoPath) {
            return {
              photoPath: resJson.photoPath,
              downloadUrl: resJson.downloadUrl,
            };
          }
        } else {
          const errText = await response.text().catch(() => 'unknown error');
          console.warn('Backend upload failed:', response.status, errText);
        }
      }
    } catch (err) {
      console.warn('Backend upload timed out or failed:', err);
    }
  }

  return null;
}

/**
 * Canonical Circle photo-sharing flow.
 *
 * Guarantees:
 * - Requires an authenticated Supabase session.
 * - Uploads to the private 'class-photos' bucket (protected by Storage RLS / backend membership check).
 * - Writes one authoritative record to 'daily_posts' (updating today's post if the user already posted today in this Circle).
 * - Returns ok: true ONLY after BOTH Storage upload AND database write succeed.
 * - Cleans up the newly uploaded Storage object on database failure.
 * - Never writes a duplicate local feed post and never fakes success with a local fallback.
 */
export async function postMemoryToCircle(
  classId: string,
  localUri: string,
  caption: string,
  options: PostMemoryOptions = {},
): Promise<PostMemoryResult> {
  const { onProgress } = options;

  if (!classId) {
    onProgress?.({ stage: 'error', progress: 0, message: 'No active circle selected.' });
    return { ok: false, message: 'No active circle selected.' };
  }

  if (!supabase) {
    onProgress?.({ stage: 'error', progress: 0, message: 'Supabase is not configured.' });
    return { ok: false, message: 'Supabase is not configured.' };
  }

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const session = sessionData?.session;
  const userId = session?.user?.id;

  if (sessionErr || !session || !userId) {
    onProgress?.({
      stage: 'error',
      progress: 0,
      message: 'Please sign in to share photos with your circle.',
    });
    return {
      ok: false,
      message: 'Please sign in to share photos with your circle.',
    };
  }

  // Verify Circle membership before uploading binary
  try {
    const { data: membership, error: memberErr } = await supabase
      .from('class_members')
      .select('id')
      .eq('class_id', classId)
      .eq('user_id', userId)
      .maybeSingle();

    if (memberErr) {
      console.warn('Membership pre-check warning:', memberErr.message);
    } else if (!membership) {
      const message = 'You must be a member of this circle to upload photos.';
      onProgress?.({ stage: 'error', progress: 0, message });
      return { ok: false, message };
    }
  } catch (err) {
    console.warn('Membership pre-check error:', err);
  }

  // Stage 1: Upload photo to private Storage bucket
  onProgress?.({ stage: 'uploading', progress: 40, message: 'Uploading photo...' });

  const uploadResult = await uploadCirclePhoto(
    localUri,
    classId,
    userId,
    session.access_token,
  );

  if (!uploadResult?.photoPath) {
    const message = 'Failed to upload photo to circle storage. Please check your connection and try again.';
    onProgress?.({ stage: 'error', progress: 0, message });
    return { ok: false, message };
  }

  const photoPath = uploadResult.photoPath;
  const trimmedCaption = caption.trim() || null;
  const todayDate = new Date().toISOString().slice(0, 10);

  // Stage 2: Persist single authoritative post record in 'daily_posts'
  onProgress?.({ stage: 'creating-post', progress: 80, message: 'Saving memory...' });

  let postId: string | undefined;
  let dbErrorMessage: string | undefined;

  try {
    const { data: existingPost, error: existingErr } = await supabase
      .from('daily_posts')
      .select('id')
      .eq('class_id', classId)
      .eq('user_id', userId)
      .eq('post_date', todayDate)
      .is('deleted_at', null)
      .maybeSingle();

    if (existingErr) {
      dbErrorMessage = existingErr.message;
    } else if (existingPost) {
      const { data: updatedPost, error: updateErr } = await supabase
        .from('daily_posts')
        .update({
          photo_path: photoPath,
          caption: trimmedCaption,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingPost.id)
        .select('id')
        .single();

      if (!updateErr && updatedPost?.id) {
        postId = updatedPost.id;
      } else {
        dbErrorMessage = updateErr?.message;
      }
    } else {
      const { data: insertedPost, error: insertErr } = await supabase
        .from('daily_posts')
        .insert({
          class_id: classId,
          user_id: userId,
          photo_path: photoPath,
          post_date: todayDate,
          caption: trimmedCaption,
        })
        .select('id')
        .single();

      if (!insertErr && insertedPost?.id) {
        postId = insertedPost.id;
      } else {
        dbErrorMessage = insertErr?.message;
      }
    }
  } catch (dbErr) {
    dbErrorMessage = dbErr instanceof Error ? dbErr.message : String(dbErr);
    console.warn('Direct Supabase DB write failed, trying backend:', dbErrorMessage);
  }

  // Fallback to backend API if direct DB write failed
  if (!postId) {
    const backendUrl = getBackendUrl();
    try {
      const postRes = await fetchWithTimeout(
        `${backendUrl}/api/posts`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            classId,
            photoPath,
            caption: trimmedCaption || undefined,
          }),
        },
        8000,
      );

      if (postRes.ok) {
        const postJson = await postRes.json().catch(() => ({}));
        if (postJson?.post?.id) {
          postId = postJson.post.id;
        }
      } else {
        const errorData = await postRes.json().catch(() => ({}));
        dbErrorMessage =
          errorData?.message || `Failed to save memory (HTTP ${postRes.status}).`;
      }
    } catch (fetchErr) {
      dbErrorMessage =
        fetchErr instanceof Error
          ? fetchErr.message
          : 'Backend request failed while saving memory.';
    }
  }

  if (!postId) {
    // Clean up orphaned object so storage doesn't accumulate unreferenced files
    await cleanupUploadedObject(photoPath);
    const message = dbErrorMessage || 'Could not save your memory to the circle. Please try again.';
    onProgress?.({ stage: 'error', progress: 0, message });
    return { ok: false, message };
  }

  onProgress?.({ stage: 'complete', progress: 100, message: 'Memory shared with circle!' });

  return {
    ok: true,
    postId,
    photoPath,
    downloadUrl: uploadResult.downloadUrl,
  };
}

/**
 * Progress-aware adapter for components migrating from the removed photo-upload-v2 module.
 * Delegates directly to the canonical postMemoryToCircle pipeline.
 */
export async function uploadPhotoToCircle(
  localUri: string,
  circleId: string,
  caption: string,
  onProgress?: (progress: UploadProgress) => void,
): Promise<UploadResult> {
  onProgress?.({ stage: 'processing', progress: 15, message: 'Preparing photo...' });

  const result = await postMemoryToCircle(circleId, localUri, caption, { onProgress });

  if (!result.ok) {
    return {
      success: false,
      error: result.message || 'Upload failed',
    };
  }

  return {
    success: true,
    photoPath: result.photoPath,
    downloadUrl: result.downloadUrl,
    postId: result.postId,
  };
}
