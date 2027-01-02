import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { FeedPost } from '@/components/memory/FeedPost';
import { LookBackCard } from '@/components/memory/LookBackCard';
import { TodayStrip } from '@/components/memory/TodayStrip';
import { PerchedCat } from '@/components/cat/PerchedCat';
import { NoCircle } from '@/components/NoCircle';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { FeedSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { spacing } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useAuth } from '@/hooks/useAuth';
import { useCircleFeed } from '@/hooks/useCircleFeed';
import { isToday } from '@/lib/format';
import { refreshWidgets } from '@/lib/widgets';
import { useDailyIdea } from '@/hooks/useDailyIdea';
import { errorMessage } from '@/lib/api';

/** The active circle's photos, newest first. */
export default function HomeScreen() {
  const showToast = useToast();
  const { user } = useAuth();
  const { activeCircle, isLoading: loadingCircles, error: circleError, refreshCircles } = useCircles();
  const { posts, isLoading, error, refresh, heart } = useCircleFeed(activeCircle?.id);

  const idea = useDailyIdea(Boolean(activeCircle));

  const refreshAll = () => Promise.all([refreshCircles(), refresh()]);
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  const latestId = posts[0]?.id;
  useEffect(() => {
    if (latestId) refreshWidgets();
  }, [latestId]);

  const postedToday = posts.some((post) => post.authorId === user?.id && isToday(post.createdAt));

  const body = () => {
    if (!activeCircle) {
      if (loadingCircles) return <FeedSkeleton />;
      if (user && circleError) return <Retry message={circleError} onPress={refreshAll} />;
      return <NoCircle />;
    }
    if (isLoading) return <FeedSkeleton />;
    if (error && !posts.length) return <Retry message={error} onPress={refreshAll} />;
    if (!posts.length) {
      return (
        <EmptyState
          title="No photos yet"
          message={`Yours will be the first one in ${activeCircle.name}.${idea ? ` An idea for today: ${idea}` : ''}`}
          action={{ label: 'Add a photo', onPress: () => router.push('/create') }}
        />
      );
    }
    return (
      <>
        <TodayStrip posts={posts} memberCount={activeCircle.memberCount} userId={user?.id} idea={idea} />
        <LookBackCard key={activeCircle.id} circle={activeCircle} />
        <View style={styles.feed}>
          {posts.map((post) => (
            <FeedPost
              key={post.id}
              memory={post}
              onHeart={() => heart(post.id).catch((err) => showToast(errorMessage(err), 'error'))}
            />
          ))}
        </View>
      </>
    );
  };

  return (
    <Screen
      title={activeCircle?.name ?? 'Memora'}
      subtitle={today}
      tabs
      action={posts.length > 0 && <PerchedCat mood={postedToday ? 'sleep' : 'sit'} />}
      onRefresh={refreshAll}
    >
      {body()}
    </Screen>
  );
}

function Retry({ message, onPress }: { message: string; onPress: () => void }) {
  return (
    <EmptyState title="Photos did not load" mood="sad" message={message} action={{ label: 'Try again', onPress }} />
  );
}

const styles = StyleSheet.create({ feed: { gap: spacing.xxl } });
