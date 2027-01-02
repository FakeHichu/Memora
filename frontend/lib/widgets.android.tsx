import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { registerWidgetTaskHandler, requestWidgetUpdate } from 'react-native-android-widget';
import { CatWidget, TodayWidget } from '@/components/widgets/MemoraWidgets';
import { api } from '@/lib/api';
import { getCircleFeed } from '@/lib/memories';
import { ACTIVE_CIRCLE_KEY, WIDGET_STATE_KEY } from '@/lib/storage-keys';
import { supabase } from '@/lib/supabase/client';
import { circleState, type WidgetState } from '@/lib/widget-state';

/** These names must match the widgets listed in app.json. */
const WIDGETS = { MemoraToday: TodayWidget, MemoraCat: CatWidget };
type WidgetName = keyof typeof WIDGETS;

const HOP_MS = 900;

async function fetchState(): Promise<WidgetState> {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  if (!data.session) return { kind: 'signed-out' };
  const [{ classes }, activeId] = await Promise.all([
    api<{ classes: { id: string; name: string; member_count?: number }[] }>('/classes'),
    AsyncStorage.getItem(ACTIVE_CIRCLE_KEY),
  ]);
  const circle = classes.find(({ id }) => id === activeId) ?? classes[0];
  if (!circle) return { kind: 'no-circle' };
  const photos = await getCircleFeed(circle.id);
  return circleState({ name: circle.name, memberCount: circle.member_count ?? 1 }, photos, data.session.user.id);
}

async function loadState(): Promise<WidgetState> {
  const state = await fetchState();
  await AsyncStorage.setItem(WIDGET_STATE_KEY, JSON.stringify(state));
  return state;
}

async function savedState(): Promise<WidgetState> {
  const saved = await AsyncStorage.getItem(WIDGET_STATE_KEY);
  return saved ? (JSON.parse(saved) as WidgetState) : { kind: 'not-loaded' };
}

/** Follows the phone's own light or dark setting. */
const draw = (name: WidgetName, state: WidgetState, petted = false) => {
  const Widget = WIDGETS[name];
  return {
    light: <Widget state={state} mode="light" petted={petted} />,
    dark: <Widget state={state} mode="dark" petted={petted} />,
  };
};

export function registerWidgets() {
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED') return;
    const name = widgetInfo.widgetName as WidgetName;
    if (clickAction === 'PET_CAT') {
      // Uses what is already on screen, so the cat reacts without waiting for the network.
      const state = await savedState();
      renderWidget(draw(name, state, true));
      await new Promise((resolve) => setTimeout(resolve, HOP_MS));
      renderWidget(draw(name, state));
      return;
    }
    renderWidget(draw(name, await loadState().catch(savedState)));
  });
}

/** Redraws the widgets after something changed in the app, including signing out. */
export async function refreshWidgets(): Promise<void> {
  try {
    const state = await loadState();
    await Promise.all(
      (Object.keys(WIDGETS) as WidgetName[]).map((widgetName) =>
        requestWidgetUpdate({ widgetName, renderWidget: () => draw(widgetName, state) }),
      ),
    );
  } catch (error) {
    console.warn('Could not refresh the widgets:', error);
  }
}
