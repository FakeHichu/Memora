import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { HeartButton } from '@/components/memory/HeartButton';
import { Photo } from '@/components/memory/Photo';
import { PhotoViewer } from '@/components/memory/PhotoViewer';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { Touchable } from '@/components/ui/Touchable';
import { useToast } from '@/components/ui/Toast';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { confirm } from '@/lib/dialog';
import { count, timeAgo } from '@/lib/format';
import { deleteLocalMemory, updateLocalCaption } from '@/lib/local-memories';
import { toggleHeart, withHeartToggled } from '@/lib/memories';
import { getPostDetails, type PostDetails } from '@/lib/post-details';
import { useStyles } from '@/providers/ThemeProvider';

export default function PostScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const styles = useStyles(createStyles);
  const showToast = useToast();
  const [details, setDetails] = useState<PostDetails | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  const [fullScreen, setFullScreen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const found = await getPostDetails(postId);
      setDetails(found);
      setStatus(found ? 'ready' : 'missing');
    } catch {
      setStatus('failed');
    }
  }, [postId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (status !== 'ready' || !details) {
    return (
      <Screen back="/home">
        {status === 'loading' ? (
          <Loading />
        ) : status === 'missing' ? (
          <EmptyState
            title="This photo is gone"
            mood="sad"
            message="It was deleted, or it belongs to a circle you are not in."
            action={{ label: 'Go home', onPress: () => router.replace('/home') }}
          />
        ) : (
          <EmptyState
            title="The photo did not load"
            mood="sad"
            message="Check your connection and try again."
            action={{ label: 'Try again', onPress: load }}
          />
        )}
      </Screen>
    );
  }

  const { memory, comments, isMine } = details;

  /** Runs a change with the buttons locked and reports any problem. */
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      showToast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const flipHeart = () => setDetails((prev) => prev && { ...prev, memory: withHeartToggled(prev.memory) });

  const heart = async () => {
    flipHeart();
    try {
      await toggleHeart(memory.id);
    } catch (error) {
      flipHeart();
      showToast(errorMessage(error), 'error');
    }
  };

  const saveCaption = () =>
    run(async () => {
      const caption = (draft ?? '').trim();
      if (memory.isLocal) await updateLocalCaption(memory.id, caption);
      else await api(`/posts/${memory.id}`, { method: 'PATCH', body: { caption } });
      setDetails({ ...details, memory: { ...memory, caption } });
      setDraft(null);
    });

  const remove = async () => {
    const sure = await confirm({
      title: 'Delete this photo?',
      message: memory.isLocal ? 'It will be removed from this device.' : 'Your classmates will no longer see it.',
      action: 'Delete',
    });
    if (!sure) return;
    await run(async () => {
      if (memory.isLocal) await deleteLocalMemory(memory.id);
      else await api(`/posts/${memory.id}`, { method: 'DELETE' });
      showToast('Photo deleted');
      if (router.canGoBack()) router.back();
      else router.replace('/home');
    });
  };

  const sendComment = () =>
    run(async () => {
      await api(`/posts/${memory.id}/comments`, { method: 'POST', body: { content: comment.trim() } });
      setComment('');
      await load();
    });

  return (
    <Screen
      back="/home"
      onRefresh={load}
      action={
        isMine && (
          <View style={styles.row}>
            <IconButton icon="pencil" label="Edit caption" onPress={() => setDraft(memory.caption)} disabled={busy} />
            <IconButton icon="trash" label="Delete photo" onPress={remove} disabled={busy} />
          </View>
        )
      }
    >
      <Touchable
        pressedScale={0.985}
        onPress={() => setFullScreen(true)}
        accessibilityRole="button"
        accessibilityLabel="View full screen"
      >
        <Photo uri={memory.uri} createdAt={memory.createdAt} caption={memory.caption} />
      </Touchable>

      {memory.isLocal ? (
        <Text style={styles.muted}>Only on this device</Text>
      ) : (
        <View style={styles.row}>
          <Avatar name={memory.authorName ?? ''} photoUri={memory.authorAvatar} />
          <View style={styles.fill}>
            <Text style={styles.name}>{memory.authorName}</Text>
            <Text style={styles.muted}>{timeAgo(memory.createdAt)}</Text>
          </View>
          <HeartButton hearts={memory.hearts} hearted={memory.hearted} onPress={heart} />
        </View>
      )}

      {draft !== null ? (
        <View style={styles.form}>
          <TextField label="Caption" value={draft} onChangeText={setDraft} multiline maxLength={280} autoFocus />
          <View style={styles.row}>
            <Button title="Save" onPress={saveCaption} loading={busy} style={styles.fill} />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setDraft(null)}
              disabled={busy}
              style={styles.fill}
            />
          </View>
        </View>
      ) : memory.caption ? (
        <Text style={styles.caption}>{memory.caption}</Text>
      ) : null}

      {!memory.isLocal && (
        <View style={styles.form}>
          <Text style={styles.heading} accessibilityRole="header">
            {comments.length ? count(comments.length, 'comment') : 'No comments yet'}
          </Text>
          {comments.map((item) => (
            <Animated.View key={item.id} entering={FadeInDown.duration(220)} layout={LinearTransition}>
              <Text style={styles.name}>
                {item.authorName} <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </Text>
              <Text style={styles.comment}>{item.content}</Text>
            </Animated.View>
          ))}
          <TextField
            label="Add a comment"
            value={comment}
            onChangeText={setComment}
            maxLength={500}
            onSubmitEditing={() => comment.trim() && sendComment()}
          />
          <Button title="Send" onPress={sendComment} loading={busy && draft === null} disabled={!comment.trim()} />
        </View>
      )}

      <PhotoViewer
        uri={memory.uri}
        caption={memory.caption}
        visible={fullScreen}
        onClose={() => setFullScreen(false)}
      />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    fill: { flex: 1, minWidth: 0 },
    form: { gap: spacing.lg },
    name: { ...typography.label, color: colors.textPrimary },
    muted: { ...typography.small, color: colors.textMuted },
    time: { ...typography.caption, fontWeight: '400', color: colors.textMuted },
    caption: { ...typography.body, fontSize: 18, lineHeight: 28, color: colors.textPrimary },
    comment: { ...typography.body, color: colors.textSecondary },
    heading: { ...typography.heading, color: colors.textPrimary },
  });
