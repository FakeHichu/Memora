import React, { useEffect } from 'react';
import { Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { IconButton } from '@/components/ui/Button';
import { onPhoto, spacing, springs } from '@/constants/theme';

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const CLOSE_AFTER = 110;

type PhotoViewerProps = { uri: string; caption: string; visible: boolean; onClose: () => void };

/** Full screen photo. Pinch or double tap to zoom, drag to look around, and pull away to close. */
export function PhotoViewer({ visible, onClose, ...photo }: PhotoViewerProps) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.fill}>
        <Viewer {...photo} onClose={onClose} />
      </GestureHandlerRootView>
    </Modal>
  );
}

function Viewer({ uri, caption, onClose }: Omit<PhotoViewerProps, 'visible'>) {
  const { width, height } = useWindowDimensions();
  const open = useSharedValue(0);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  useEffect(() => {
    open.set(withSpring(1, springs.settle));
  }, [open]);

  const close = () => {
    open.set(withTiming(0, { duration: 160 }, () => scheduleOnRN(onClose)));
  };

  const settle = (zoom: number) => {
    'worklet';
    const limitX = ((zoom - 1) * width) / 2;
    const limitY = ((zoom - 1) * height) / 2;
    scale.set(withSpring(zoom, springs.settle));
    x.set(withSpring(zoom === 1 ? 0 : Math.min(limitX, Math.max(-limitX, x.get())), springs.settle));
    y.set(withSpring(zoom === 1 ? 0 : Math.min(limitY, Math.max(-limitY, y.get())), springs.settle));
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.set(scale.get());
    })
    .onUpdate((event) => {
      scale.set(Math.min(MAX_ZOOM * 1.2, Math.max(0.8, startScale.get() * event.scale)));
    })
    .onEnd(() => settle(Math.min(MAX_ZOOM, Math.max(1, scale.get()))));

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      startX.set(x.get());
      startY.set(y.get());
    })
    .onUpdate((event) => {
      x.set(startX.get() + event.translationX);
      y.set(startY.get() + event.translationY);
    })
    .onEnd((event) => {
      if (scale.get() <= 1.01 && (Math.abs(y.get()) > CLOSE_AFTER || Math.abs(event.velocityY) > 900)) {
        y.set(withTiming(Math.sign(y.get()) * height, { duration: 200 }));
        open.set(withTiming(0, { duration: 200 }, () => scheduleOnRN(onClose)));
      } else settle(Math.max(1, scale.get()));
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => settle(scale.get() > 1.01 ? 1 : TAP_ZOOM));

  const backdrop = useAnimatedStyle(() => {
    const pulled = scale.get() > 1.01 ? 0 : Math.min(1, Math.abs(y.get()) / (height * 0.6));
    return { opacity: open.get() * (1 - pulled * 0.8) };
  });
  const picture = useAnimatedStyle(() => {
    const pulled = scale.get() > 1.01 ? 0 : Math.min(1, Math.abs(y.get()) / height);
    return {
      opacity: Math.min(1, open.get() * 1.5),
      transform: [
        { translateX: x.get() },
        { translateY: y.get() },
        { scale: scale.get() * interpolate(open.get(), [0, 1], [0.9, 1]) * (1 - pulled * 0.25) },
      ],
    };
  });

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
        <Animated.View style={styles.fill}>
          <Animated.Image
            source={{ uri }}
            style={[styles.fill, picture]}
            resizeMode="contain"
            accessibilityLabel={caption || 'Photo'}
          />
        </Animated.View>
      </GestureDetector>
      <SafeAreaView style={styles.close} pointerEvents="box-none">
        <IconButton icon="close" label="Close" color={onPhoto.heart} onPress={close} />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: onPhoto.scrim },
  close: { position: 'absolute', top: spacing.sm, left: spacing.sm },
});
