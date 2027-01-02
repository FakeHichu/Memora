import { getLocalMemories } from '@/lib/local-memories';
import type { Memory } from '@/lib/memories';
import { supabase } from '@/lib/supabase/client';

export type Comment = { id: string; content: string; authorName: string; createdAt: string };
export type PostDetails = { memory: Memory; comments: Comment[]; isMine: boolean };

/** Finds a photo on this device first, then in the circles this person can see. Null if it is in neither. */
export async function getPostDetails(postId: string): Promise<PostDetails | null> {
  const local = (await getLocalMemories()).find((memory) => memory.id === postId);
  if (local) return { memory: local, comments: [], isMine: true };
  if (!supabase) return null;

  const { data: auth } = await supabase.auth.getSession();
  const userId = auth.session?.user.id;
  const { data: post, error } = await supabase
    .from('daily_posts')
    .select(
      `*, reactions (reaction_type, user_id),
       comments (id, user_id, content, created_at)`,
    )
    .eq('id', postId)
    .maybeSingle();
  if (error) throw new Error('Could not load this photo. Check your connection and try again.');
  if (!post) return null;

  const reactions: { reaction_type: string; user_id: string }[] = post.reactions ?? [];
  const comments: { id: string; user_id: string; content: string; created_at: string }[] = post.comments ?? [];
  // Posts and comments have no database link to profiles, so names come from a second query.
  const people = [...new Set([post.user_id, ...comments.map((comment) => comment.user_id)])];
  const [{ data: signed }, { data: profiles }] = await Promise.all([
    supabase.storage.from('class-photos').createSignedUrl(post.photo_path, 3600),
    supabase.from('profiles').select('id, display_name, username, avatar_path').in('id', people),
  ]);
  const author = (id: string) => profiles?.find((profile) => profile.id === id);
  const nameFor = (id: string) => author(id)?.display_name || author(id)?.username || 'Classmate';

  return {
    isMine: post.user_id === userId,
    memory: {
      id: post.id,
      uri: signed?.signedUrl ?? '',
      caption: post.caption ?? '',
      createdAt: post.created_at,
      authorId: post.user_id,
      authorName: nameFor(post.user_id),
      authorAvatar: author(post.user_id)?.avatar_path,
      hearts: reactions.length,
      hearted: reactions.some((r) => r.user_id === userId && r.reaction_type === 'heart'),
      comments: comments.length,
    },
    comments: comments
      .map((c) => ({ id: c.id, content: c.content, createdAt: c.created_at, authorName: nameFor(c.user_id) }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}
