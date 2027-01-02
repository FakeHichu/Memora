import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { PerchedCat } from '@/components/cat/PerchedCat';
import { Photo } from '@/components/memory/Photo';
import { Flash, Viewfinder } from '@/components/memory/Viewfinder';
import { Button } from '@/components/ui/Button';
import { List, Row } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useDailyIdea } from '@/hooks/useDailyIdea';
import { errorMessage } from '@/lib/api';
import { saveLocalMemory } from '@/lib/local-memories';
import { postMemoryToCircle } from '@/lib/photo-upload';
import { haptics } from '@/lib/haptics';
import { pickPhoto } from '@/lib/pick-photo';
import { useStyles } from '@/providers/ThemeProvider';

export default function CreateScreen() {
  const styles = useStyles(createStyles);
  const showToast = useToast();
  const { circles, activeCircle, selectCircle } = useCircles();
  const idea = useDailyIdea(Boolean(activeCircle));
  const [photo, setPhoto] = useState<{ uri: string; takenAt: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const choose = async (source: 'camera' | 'library') => {
    try {
      const uri = await pickPhoto(source);
      if (uri) setPhoto({ uri, takenAt: new Date().toISOString() });
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const share = async () => {
    if (!photo) return;
    setBusy(true);
    try {
      if (activeCircle) {
        const result = await postMemoryToCircle(activeCircle.id, photo.uri, caption);
        if (!result.ok) throw new Error(result.message);
        showToast(`Shared with ${activeCircle.name}`);
      } else {
        await saveLocalMemory(photo.uri, caption.trim());
        showToast('Saved on this device');
      }
      haptics.success();
      setPhoto(null);
      setCaption('');
      router.navigate(activeCircle ? '/home' : '/memories');
    } catch (error) {
      showToast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const destination = activeCircle
    ? 'One photo a day. A second one today replaces the first.'
    : 'You are not in a circle, so this stays on your device.';

  return (
    <Screen
      title="Add a photo"
      subtitle={destination}
      tabs
      action={<PerchedCat key={photo?.uri} mood={photo ? 'snap' : 'sit'} />}
    >
      {photo ? (
        <View key={photo.uri}>
          <Photo uri={photo.uri} createdAt={photo.takenAt} caption="Chosen photo" />
          <Flash />
        </View>
      ) : (
        <Viewfinder>
          <Text style={styles.hint}>{idea ? 'An idea for today' : 'No photo chosen'}</Text>
          {idea && <Text style={styles.idea}>{idea}</Text>}
        </Viewfinder>
      )}
      <View style={styles.sources}>
        {Platform.OS !== 'web' && (
          <Button
            title="Take photo"
            icon="camera"
            variant="secondary"
            onPress={() => choose('camera')}
            disabled={busy}
            style={styles.source}
          />
        )}
        <Button
          title={photo ? 'Choose another' : 'Choose photo'}
          icon="picture"
          variant={photo || Platform.OS !== 'web' ? 'secondary' : 'primary'}
          onPress={() => choose('library')}
          disabled={busy}
          style={styles.source}
        />
      </View>
      <TextField
        label="Caption (optional)"
        value={caption}
        onChangeText={setCaption}
        multiline
        maxLength={280}
        editable={!busy}
      />
      {circles.length > 1 && (
        <List title="Share with">
          {circles.map((circle) => (
            <Row
              key={circle.id}
              label={circle.name}
              selected={circle.id === activeCircle?.id}
              onPress={() => selectCircle(circle.id)}
            />
          ))}
        </List>
      )}
      <Button
        title={activeCircle ? `Share with ${activeCircle.name}` : 'Save on this device'}
        onPress={share}
        loading={busy}
        disabled={!photo}
      />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    idea: { ...typography.title, color: colors.textPrimary, textAlign: 'center' },
    hint: { ...typography.body, color: colors.textMuted },
    sources: { flexDirection: 'row', gap: spacing.md, marginTop: -spacing.sm },
    source: { flex: 1 },
  });
