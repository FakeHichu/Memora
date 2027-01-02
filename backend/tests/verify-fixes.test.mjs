import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dateStamp, groupByMonth, timeAgo } from '../../frontend/lib/format.ts';
import { resolveBackendUrl } from '../../frontend/lib/backend-url.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

test('Android emulator resolves backend URL to 10.0.2.2 when unset or localhost in dev', () => {
  assert.equal(
    resolveBackendUrl({ configuredUrl: '', platformOS: 'android', isDev: true }),
    'http://10.0.2.2:4000',
  );
  assert.equal(
    resolveBackendUrl({ configuredUrl: 'http://localhost:4000/', platformOS: 'android', isDev: true }),
    'http://10.0.2.2:4000',
  );
  assert.equal(
    resolveBackendUrl({ configuredUrl: 'http://127.0.0.1:4500', platformOS: 'android', isDev: true }),
    'http://10.0.2.2:4500',
  );
});

test('Android preserves LAN IP and production HTTPS URLs', () => {
  assert.equal(
    resolveBackendUrl({ configuredUrl: 'http://192.168.1.42:4000/', platformOS: 'android', isDev: true }),
    'http://192.168.1.42:4000',
  );
  assert.equal(
    resolveBackendUrl({ configuredUrl: 'https://api.memora.app/', platformOS: 'android', isDev: false }),
    'https://api.memora.app',
  );
});

test('Web and iOS resolve localhost by default and preserve configured URLs', () => {
  assert.equal(
    resolveBackendUrl({ configuredUrl: '', platformOS: 'web', isDev: true }),
    'http://localhost:4000',
  );
  assert.equal(
    resolveBackendUrl({ configuredUrl: 'https://api.memora.app', platformOS: 'ios', isDev: false }),
    'https://api.memora.app',
  );
});

test('Duplicate upload module is removed and no callers import photo-upload-v2', () => {
  assert.equal(
    fs.existsSync(path.join(repoRoot, 'frontend/lib/photo-upload-v2.ts')),
    false,
    'frontend/lib/photo-upload-v2.ts should be removed',
  );
  const feedHook = fs.readFileSync(path.join(repoRoot, 'frontend/hooks/useCircleFeed.ts'), 'utf8');

  assert.doesNotMatch(feedHook, /photo-upload-v2/);
  const memories = fs.readFileSync(path.join(repoRoot, 'frontend/lib/memories.ts'), 'utf8');
  assert.match(memories, /\/classes\/\$\{circleId\}\/feed/);
  assert.match(feedHook, /table:\s*'daily_posts'/);
});

test('Canonical postMemoryToCircle never saves locally or fakes success', () => {
  const uploadSrc = fs.readFileSync(path.join(repoRoot, 'frontend/lib/photo-upload.ts'), 'utf8');
  assert.doesNotMatch(uploadSrc, /publishLocalPhoto/);
  assert.match(uploadSrc, /cleanupUploadedObject\(photoPath\)/);
  assert.match(uploadSrc, /Please sign in to share photos with your circle\./);
  assert.match(uploadSrc, /You must be a member of this circle to upload photos\./);
  assert.match(uploadSrc, /if \(!photoPath\) throw/);
});

test('Fake sample feed posts and members are removed from home and circle screens', () => {
  const homeSrc = fs.readFileSync(path.join(repoRoot, 'frontend/app/(tabs)/home.tsx'), 'utf8');
  const circleSrc = fs.readFileSync(path.join(repoRoot, 'frontend/app/(tabs)/circle.tsx'), 'utf8');
  const createSrc = fs.readFileSync(path.join(repoRoot, 'frontend/app/(tabs)/create.tsx'), 'utf8');

  assert.doesNotMatch(homeSrc, /DEFAULT_FEED_POSTS/);
  assert.doesNotMatch(circleSrc, /DEFAULT_CIRCLE_POSTS/);
  assert.doesNotMatch(circleSrc, /DEFAULT_MEMBERS/);
  assert.match(createSrc, /if \(!result\.ok\)/);
  assert.doesNotMatch(circleSrc, /images\.unsplash\.com/);
});

test('OAuth configuration uses AsyncStorage, PKCE, single code exchange, and no token logging', () => {
  const clientSrc = fs.readFileSync(path.join(repoRoot, 'frontend/lib/supabase/client.ts'), 'utf8');
  const authSrc = fs.readFileSync(path.join(repoRoot, 'frontend/lib/supabase/auth.ts'), 'utf8');
  const callbackSrc = fs.readFileSync(path.join(repoRoot, 'frontend/app/(auth)/callback.tsx'), 'utf8');

  assert.match(clientSrc, /storage:\s*AsyncStorage/);
  assert.match(clientSrc, /persistSession:\s*true/);
  assert.match(clientSrc, /autoRefreshToken:\s*true/);
  assert.match(clientSrc, /detectSessionInUrl:\s*false/);
  assert.match(clientSrc, /flowType:\s*'pkce'/);
  assert.match(authSrc, /export async function exchangeAuthCodeOnce/);
  assert.doesNotMatch(authSrc, /console\.log\('WebBrowser result:'/);
  assert.match(callbackSrc, /exchangeAuthCodeOnce\(code\)/);
});

test('Backend enforces photoPath scoping and shorter signed URL expiry', () => {
  const controllerSrc = fs.readFileSync(
    path.join(repoRoot, 'backend/src/controllers/post.controller.ts'),
    'utf8',
  );
  const serviceSrc = fs.readFileSync(
    path.join(repoRoot, 'backend/src/services/post.service.ts'),
    'utf8',
  );

  assert.match(controllerSrc, /expectedPrefix = `\$\{parsed\.data\.classId\}\/\$\{req\.userId\}\/`/);
  assert.match(controllerSrc, /includes\("\.\."\)/);
  assert.match(controllerSrc, /createSignedDownloadUrl\(uploadedPath, 3600\)/);
  assert.match(serviceSrc, /3600,/);
});

test('Member list reads profile columns that exist', () => {
  const src = fs.readFileSync(path.join(repoRoot, 'backend/src/services/class.service.ts'), 'utf8');
  assert.match(src, /select\("id, username, display_name, avatar_path"\)/);
  assert.doesNotMatch(src, /full_name/);
});

test('Dates read well and bad dates stay blank', () => {
  const now = Date.parse('2027-01-02T12:00:00Z');
  assert.equal(dateStamp('2027-01-02T12:00:00'), "2 JAN '27");
  assert.equal(dateStamp('nonsense'), '');
  assert.equal(timeAgo('2027-01-02T11:59:40Z', now), 'Just now');
  assert.equal(timeAgo('2027-01-02T09:00:00Z', now), '3h ago');
  assert.equal(timeAgo('nonsense', now), '');
});

test('Photos are grouped by month in order', () => {
  const at = (createdAt) => ({ createdAt });
  const groups = groupByMonth([at('2027-01-02T12:00:00'), at('2027-01-01T12:00:00'), at('2026-12-30T12:00:00')]);
  assert.deepEqual(groups.map((group) => group.items.length), [2, 1]);
});
