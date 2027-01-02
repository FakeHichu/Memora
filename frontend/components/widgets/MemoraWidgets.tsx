import React from 'react';
import { FlexWidget, ImageWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { onPhoto, themes, type ThemeMode } from '@/constants/theme';
import { dateStamp } from '@/lib/format';
import { widgetWords, type WidgetState } from '@/lib/widget-state';
import { catSvg, type WidgetCat } from './catSvg';

type WidgetProps = {
  state: WidgetState;
  mode: ThemeMode;
  /** Shown for a moment after someone taps the cat. */ petted?: boolean;
};

type Hex = `#${string}`;
const open = (path: string) => ({ clickAction: 'OPEN_URI', clickActionData: { uri: `memora://${path}` } }) as const;

const poseFor = (state: WidgetState, petted?: boolean): WidgetCat =>
  petted ? 'happy' : state.kind === 'circle' ? (state.mine ? 'asleep' : 'awake') : 'wave';

function CatPicture({ state, mode, petted, size }: WidgetProps & { size: number }) {
  return (
    <FlexWidget clickAction="PET_CAT" accessibilityLabel="Play with the cat">
      <SvgWidget svg={catSvg(poseFor(state, petted), mode)} style={{ width: size, height: size }} />
    </FlexWidget>
  );
}

/** Small: the cat, and whether today's photo is done. */
export function CatWidget(props: WidgetProps) {
  const colors = themes[props.mode];
  const words = widgetWords(props.state);
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height: 'match_parent',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 8,
        borderRadius: 24,
        backgroundColor: colors.card as Hex,
      }}
      {...open(words.path)}
    >
      <CatPicture {...props} size={96} />
      <TextWidget
        text={words.short}
        maxLines={1}
        style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary as Hex, marginTop: 4 }}
      />
    </FlexWidget>
  );
}

/** Wide: the latest photo as a print, who has posted today, and the cat. */
export function TodayWidget(props: WidgetProps) {
  const { state, mode } = props;
  const colors = themes[mode];
  const words = widgetWords(state);
  const photo = state.kind === 'circle' ? state.photo : null;
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 24,
        backgroundColor: colors.card as Hex,
      }}
      {...open(words.path)}
    >
      {photo && (
        <FlexWidget
          style={{
            padding: 4,
            paddingBottom: 12,
            marginRight: 12,
            borderRadius: 2,
            backgroundColor: onPhoto.paper as Hex,
          }}
          {...open(`post/${photo.id}`)}
          accessibilityLabel={`Photo by ${photo.author}`}
        >
          <OverlapWidget>
            <ImageWidget image={photo.uri as `https:${string}`} imageWidth={84} imageHeight={84} resizeMode="cover" />
            <FlexWidget
              style={{ width: 84, height: 84, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 4 }}
            >
              <TextWidget
                text={dateStamp(photo.createdAt)}
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  color: onPhoto.stamp as Hex,
                  textShadowColor: '#3C1000',
                  textShadowRadius: 4,
                  textShadowOffset: { width: 0, height: 0 },
                }}
              />
            </FlexWidget>
          </OverlapWidget>
        </FlexWidget>
      )}
      <FlexWidget style={{ flex: 1, justifyContent: 'center' }}>
        <TextWidget
          text={words.title}
          maxLines={1}
          style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary as Hex }}
        />
        <TextWidget
          text={words.detail}
          maxLines={2}
          style={{ fontSize: 13, color: colors.textMuted as Hex, marginTop: 2 }}
        />
        <TextWidget
          text={words.action}
          maxLines={1}
          style={{ fontSize: 13, fontWeight: '700', color: colors.accent as Hex, marginTop: 6 }}
        />
      </FlexWidget>
      <CatPicture {...props} size={88} />
    </FlexWidget>
  );
}
