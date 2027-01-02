import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Cat } from '@/components/cat/Cat';
import { Photo } from '@/components/memory/Photo';
import { NoCircle } from '@/components/NoCircle';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { Touchable } from '@/components/ui/Touchable';
import { radius, spacing, springs, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useAuth } from '@/hooks/useAuth';
import { usePhotosBetween } from '@/hooks/usePhotosBetween';
import { haptics } from '@/lib/haptics';
import { guessRounds } from '@/lib/lookback';
import type { Memory } from '@/lib/memories';
import { useStyles } from '@/providers/ThemeProvider';

const DAYS = 60;
/** Each photo starts as a close-up and slowly shows the rest. Answering shows all of it at once. */
const CLOSE_UP = { from: 2.6, to: 1, ms: 7000 };
const REVEAL = { from: 2.6, to: 1, ms: 350 };

/** A short game with the circle's recent photos. Scores are never saved or shared. */
export default function GuessScreen() {
  const { user } = useAuth();
  const { activeCircle, isLoading: loadingCircles } = useCircles();
  const [range] = useState(() => {
    const now = new Date();
    return {
      from: new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS).toISOString(),
      to: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString(),
    };
  });
  const { photos, error, refresh } = usePhotosBetween(activeCircle?.id, range.from, range.to);

  return (
    <Screen back="/circle" title="Who took this?">
      {!activeCircle && !loadingCircles ? (
        <NoCircle />
      ) : error ? (
        <EmptyState
          title="Photos did not load"
          mood="sad"
          message={error}
          action={{ label: 'Try again', onPress: refresh }}
        />
      ) : photos ? (
        <Game photos={photos} myId={user?.id} />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

function Game({ photos, myId }: { photos: Memory[]; myId?: string }) {
  const styles = useStyles(createStyles);
  const [rounds, setRounds] = useState(() => guessRounds(photos, myId));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  if (!rounds.length) {
    return (
      <EmptyState
        title="Not enough photos yet"
        message={`You need recent photos from at least two classmates. The game uses the last ${DAYS} days.`}
        action={{ label: 'Back to circle', onPress: () => router.replace('/circle') }}
      />
    );
  }

  const again = () => {
    setRounds(guessRounds(photos, myId));
    setIndex(0);
    setScore(0);
    setResults([]);
    setAnswer(null);
  };

  const round = rounds[index];
  if (!round) {
    return (
      <EmptyState
        title={`${score} of ${rounds.length} right`}
        message="Only you can see this score."
        mood={score * 2 >= rounds.length ? 'happy' : 'sit'}
        action={{ label: 'Play again', onPress: again }}
        secondary={{ label: 'Done', onPress: () => (router.canGoBack() ? router.back() : router.replace('/circle')) }}
      />
    );
  }

  const correct = round.photo.authorId;
  const choose = (id: string) => {
    setAnswer(id);
    setResults([...results, id === correct]);
    if (id === correct) {
      haptics.success();
      setScore(score + 1);
    } else haptics.error();
  };

  return (
    <>
      <View style={styles.progress}>
        <Text style={styles.count}>
          Photo {index + 1} of {rounds.length}
        </Text>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {rounds.map((item, dot) => (
            <View
              key={item.photo.id}
              style={[
                styles.dot,
                dot === index && styles.now,
                results[dot] === true && styles.hit,
                results[dot] === false && styles.miss,
              ]}
            />
          ))}
        </View>
      </View>
      <Photo
        key={round.photo.id}
        uri={round.photo.uri}
        createdAt={round.photo.createdAt}
        ratio={1}
        zoom={answer ? REVEAL : CLOSE_UP}
      />
      <View style={styles.choices}>
        {round.choices.map(({ id, name }) => {
          const isRight = answer !== null && id === correct;
          const isWrong = answer === id && id !== correct;
          const verdict = isRight ? 'Took it' : isWrong ? 'Not this time' : null;
          return (
            <Choice
              key={`${index}${id}`}
              name={name}
              verdict={verdict}
              isRight={isRight}
              isWrong={isWrong}
              disabled={answer !== null}
              onPress={() => choose(id)}
            />
          );
        })}
      </View>
      {answer && (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.next}>
          <Cat mood={answer === correct ? 'happy' : 'sad'} size={72} />
          <Button
            style={styles.nextButton}
            title={index + 1 < rounds.length ? 'Next photo' : 'See score'}
            onPress={() => {
              setAnswer(null);
              setIndex(index + 1);
            }}
          />
        </Animated.View>
      )}
    </>
  );
}

type ChoiceProps = {
  name: string;
  verdict: string | null;
  isRight: boolean;
  isWrong: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** The right name pops and a wrong guess shakes its head. */
function Choice({ name, verdict, isRight, isWrong, disabled, onPress }: ChoiceProps) {
  const styles = useStyles(createStyles);
  const x = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isRight) scale.set(withSequence(withTiming(1.04, { duration: 90 }), withSpring(1, springs.pop)));
    if (isWrong) {
      const step = (to: number) => withTiming(to, { duration: 55 });
      x.set(withSequence(step(-8), step(8), step(-5), step(5), step(0)));
    }
  }, [isRight, isWrong, scale, x]);

  const react = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { scale: scale.get() }] }));
  return (
    <Animated.View style={react}>
      <Touchable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={verdict ? `${name}, ${verdict}` : name}
        style={[styles.choice, isRight && styles.right, isWrong && styles.wrong]}
      >
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {verdict && <Text style={styles.verdict}>{verdict}</Text>}
      </Touchable>
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    progress: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginVertical: -spacing.md,
    },
    count: { ...typography.body, color: colors.textMuted },
    dots: { flexDirection: 'row', gap: spacing.sm },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.raised },
    now: { backgroundColor: colors.textMuted },
    hit: { backgroundColor: colors.success },
    miss: { backgroundColor: colors.error },
    next: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    nextButton: { flex: 1 },
    choices: { gap: spacing.sm },
    choice: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    right: { borderColor: colors.success },
    wrong: { borderColor: colors.error },
    name: { ...typography.label, flexShrink: 1, color: colors.textPrimary },
    verdict: { ...typography.small, color: colors.textSecondary },
  });
