import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useCircles } from '@/contexts/CircleContext';
import { useAuth } from '@/hooks/useAuth';
import { getLocalMemories } from '@/lib/local-memories';
import { getCircleFeed, type Memory } from '@/lib/memories';

/** Every photo this person shared in any circle, plus those kept on this device. Newest first. */
export function useMyMemories() {
  const { circles } = useCircles();
  const { user } = useAuth();
  const userId = user?.id;
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    const [local, ...feeds] = await Promise.allSettled([
      getLocalMemories(),
      ...(userId ? circles.map((circle) => getCircleFeed(circle.id, { mine: '1' })) : []),
    ]);
    const shared = feeds
      .flatMap((feed) => (feed.status === 'fulfilled' ? feed.value : []))
      .filter((memory) => memory.authorId === userId);
    setMemories(
      [...(local.status === 'fulfilled' ? local.value : []), ...shared].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    );
    setFailed(feeds.some((feed) => feed.status === 'rejected'));
    setIsLoading(false);
  }, [circles, userId]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { memories, isLoading, failed, refresh };
}
