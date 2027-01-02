import { api } from '@/lib/api';

export type Memory = {
  id: string;
  uri: string;
  caption: string;
  createdAt: string;
  authorId?: string;
  authorName?: string;
  authorAvatar?: string | null;
  hearts: number;
  hearted: boolean;
  comments: number;
  /** Saved on this device only, never uploaded. */
  isLocal?: boolean;
};

type FeedPost = {
  id: string;
  user_id: string;
  photoUrl?: string;
  caption?: string | null;
  authorName?: string;
  authorAvatar?: string | null;
  created_at: string;
  reactionsMap?: Record<string, number>;
  userReaction?: string | null;
  comments?: unknown[];
};

type FeedFilter = { from?: string; to?: string; mine?: '1' };

/** The latest 50 photos, or every photo that matches the filter. */
export async function getCircleFeed(circleId: string, filter: FeedFilter = {}): Promise<Memory[]> {
  const query = new URLSearchParams(filter).toString();
  const { posts } = await api<{ posts: FeedPost[] }>(`/classes/${circleId}/feed${query && `?${query}`}`, {
    timeoutMs: query ? 20_000 : undefined,
  });
  return posts.map((post) => ({
    id: post.id,
    uri: post.photoUrl ?? '',
    caption: post.caption ?? '',
    createdAt: post.created_at,
    authorId: post.user_id,
    authorName: post.authorName ?? 'Classmate',
    authorAvatar: post.authorAvatar,
    hearts: Object.values(post.reactionsMap ?? {}).reduce((sum, n) => sum + n, 0),
    hearted: post.userReaction === 'heart',
    comments: post.comments?.length ?? 0,
  }));
}

/** Sending the same reaction again removes it. */
export const toggleHeart = (postId: string) =>
  api(`/posts/${postId}/reactions`, { method: 'POST', body: { reactionType: 'heart' } });

export const withHeartToggled = <T extends { hearts: number; hearted: boolean }>(item: T): T => ({
  ...item,
  hearted: !item.hearted,
  hearts: item.hearts + (item.hearted ? -1 : 1),
});
