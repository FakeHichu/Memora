import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { InviteCode } from '@/components/InviteCode';
import { PrintCard } from '@/components/memory/PrintCard';
import { PhotoGrid } from '@/components/memory/PhotoGrid';
import { NoCircle } from '@/components/NoCircle';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { List, Row } from '@/components/ui/List';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { GridSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useCircleFeed } from '@/hooks/useCircleFeed';
import { api, errorMessage } from '@/lib/api';
import { confirm } from '@/lib/dialog';
import { count } from '@/lib/format';
import { monthKey, monthTitle, recapMonth } from '@/lib/lookback';
import { useStyles } from '@/providers/ThemeProvider';

type Member = { id: string; name: string; avatar: string | null; role: string };

/** Who is in the circle, how to invite people, all its photos, and switching to another one. */
export default function CircleScreen() {
  const styles = useStyles(createStyles);
  const showToast = useToast();
  const { circles, activeCircle, isLoading, selectCircle, leaveCircle, refreshCircles } = useCircles();
  const circleId = activeCircle?.id;
  const { posts, isLoading: loadingPosts, error, refresh } = useCircleFeed(circleId);
  const [loaded, setLoaded] = useState<{ circleId: string; members: Member[] } | null>(null);

  const loadMembers = useCallback(async () => {
    if (!circleId) return;
    try {
      const { members } = await api<{ members: Member[] }>(`/classes/${circleId}/members`);
      setLoaded({ circleId, members });
    } catch {
      // The photos section reports connection problems for the whole screen.
    }
  }, [circleId]);

  useFocusEffect(
    useCallback(() => {
      loadMembers();
    }, [loadMembers]),
  );

  if (!activeCircle) {
    return (
      <Screen title="Circle" tabs onRefresh={refreshCircles}>
        {isLoading ? <Loading /> : <NoCircle />}
      </Screen>
    );
  }

  const month = recapMonth(activeCircle.createdAt);
  const monthPhotos = posts.filter((post) => monthKey(new Date(post.createdAt)) === month);
  const openRecap = () => router.push(`/recap/${month}`);
  const members = loaded && loaded.circleId === circleId ? loaded.members : [];

  const leave = async () => {
    const sure = await confirm({
      title: `Leave ${activeCircle.name}?`,
      message: 'You will stop seeing its photos. You need the invite code to come back.',
      action: 'Leave',
    });
    if (!sure) return;
    try {
      await leaveCircle(activeCircle.id);
      showToast(`You left ${activeCircle.name}`);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  };

  return (
    <Screen
      title={activeCircle.name}
      subtitle={[activeCircle.schoolName, count(activeCircle.memberCount, 'member')].filter(Boolean).join(', ')}
      tabs
      onRefresh={() => Promise.all([refreshCircles(), refresh(), loadMembers()])}
    >
      {activeCircle.joinCode && <InviteCode code={activeCircle.joinCode} circleName={activeCircle.name} />}

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          Photos
        </Text>
        {loadingPosts ? (
          <GridSkeleton />
        ) : posts.length ? (
          <PhotoGrid memories={posts} lead />
        ) : (
          <Text style={styles.note}>{error ?? 'Nobody has added a photo yet.'}</Text>
        )}
      </View>

      {monthPhotos.length > 0 && (
        <PrintCard
          title={`Play ${monthTitle(month)}`}
          detail="The month in a few photos"
          uris={monthPhotos.map((post) => post.uri)}
          onPress={openRecap}
        />
      )}

      <List title="Look back">
        <Row
          label="Calendar"
          detail="Every photo, day by day"
          icon="calendar"
          onPress={() => router.push('/calendar')}
        />
        {monthPhotos.length === 0 && (
          <Row
            label={`Play ${monthTitle(month)}`}
            detail="The month in a few photos"
            icon="picture"
            onPress={openRecap}
          />
        )}
        <Row
          label="Who took this?"
          detail="Guess the classmate behind a photo"
          icon="users"
          onPress={() => router.push('/guess')}
        />
      </List>

      {members.length > 0 && (
        <List title="Members">
          {members.map((member) => (
            <Row
              key={member.id}
              label={member.name}
              value={member.role === 'member' ? undefined : member.role.charAt(0).toUpperCase() + member.role.slice(1)}
              leading={<Avatar name={member.name} photoUri={member.avatar} size={36} />}
            />
          ))}
        </List>
      )}

      <List title="Your circles">
        {circles.map((circle) => (
          <Row
            key={circle.id}
            label={circle.name}
            detail={count(circle.memberCount, 'member')}
            selected={circle.id === activeCircle.id}
            onPress={() => selectCircle(circle.id)}
          />
        ))}
        <Row label="Join a circle" icon="plus" onPress={() => router.push('/join-class')} />
        <Row label="Create a circle" icon="users" onPress={() => router.push('/create-class')} />
      </List>

      <Button title={`Leave ${activeCircle.name}`} variant="destructive" onPress={leave} />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    section: { gap: spacing.md },
    heading: { ...typography.heading, color: colors.textPrimary },
    note: { ...typography.body, color: colors.textMuted },
  });
