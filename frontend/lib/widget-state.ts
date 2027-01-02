import type { Memory } from '@/lib/memories';

/** What the home screen widgets know. Kept free of React Native so it can be tested. */
export type WidgetState =
  | { kind: 'not-loaded' }
  | { kind: 'signed-out' }
  | { kind: 'no-circle' }
  | {
      kind: 'circle';
      name: string;
      posted: number;
      total: number;
      mine: boolean;
      photo: { id: string; uri: string; author: string; createdAt: string } | null;
    };

const sameDay = (iso: string, now: Date) => new Date(iso).toDateString() === now.toDateString();

export function circleState(
  circle: { name: string; memberCount: number },
  photos: Memory[],
  userId: string,
  now = new Date(),
): WidgetState {
  const today = new Set(photos.filter((photo) => sameDay(photo.createdAt, now)).map((photo) => photo.authorId));
  const latest = photos.find((photo) => photo.uri);
  return {
    kind: 'circle',
    name: circle.name,
    posted: today.size,
    total: Math.max(circle.memberCount, today.size),
    mine: today.has(userId),
    photo: latest
      ? { id: latest.id, uri: latest.uri, author: latest.authorName ?? 'a classmate', createdAt: latest.createdAt }
      : null,
  };
}

type Words = { title: string; detail: string; action: string; short: string; path: string };

export function widgetWords(state: WidgetState): Words {
  if (state.kind === 'not-loaded') {
    return {
      title: 'Memora',
      detail: 'Could not load your circle',
      action: 'Open Memora',
      short: 'Open Memora',
      path: 'home',
    };
  }
  if (state.kind === 'signed-out') {
    return { title: 'Memora', detail: 'Sign in to see your class', action: 'Sign in', short: 'Sign in', path: 'login' };
  }
  if (state.kind === 'no-circle') {
    return {
      title: 'Memora',
      detail: 'You are not in a circle yet',
      action: 'Join a circle',
      short: 'Join a circle',
      path: 'join-class',
    };
  }
  const detail =
    state.posted === 0
      ? 'No photos today yet'
      : state.posted === state.total
        ? 'Everyone has added a photo today'
        : `${state.posted} of ${state.total} added a photo today`;
  return state.mine
    ? { title: state.name, detail, action: 'Yours is in', short: 'Done for today', path: 'home' }
    : { title: state.name, detail, action: 'Add yours', short: 'Add a photo', path: 'create' };
}
