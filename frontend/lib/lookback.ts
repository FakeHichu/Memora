import type { Memory } from '@/lib/memories';

/** Months are written YYYY-MM and days YYYY-MM-DD, always in the phone's own time. */
const pad = (n: number) => String(n).padStart(2, '0');
export const monthKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
export const dayKey = (date: Date) => `${monthKey(date)}-${pad(date.getDate())}`;

const parse = (key: string) => {
  const [year, month, day = 1] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const isMonth = (key: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(key);
export const isDay = (key: string) => /^\d{4}-\d{2}-\d{2}$/.test(key) && dayKey(parse(key)) === key;

export const monthTitle = (month: string) =>
  parse(month).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
export const dayTitle = (day: string) =>
  parse(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export function shiftMonth(month: string, by: number): string {
  const date = parse(month);
  return monthKey(new Date(date.getFullYear(), date.getMonth() + by, 1));
}

/** Start and end of a month or a day, ready for the API. The end is not included. */
export function rangeOf(key: string): { from: string; to: string } {
  const start = parse(key);
  const end = isMonth(key)
    ? new Date(start.getFullYear(), start.getMonth() + 1, 1)
    : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

/** Day numbers in rows of seven from Monday, with null for the gaps. */
export function calendarCells(month: string): (number | null)[] {
  const first = parse(month);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const gap = (first.getDay() + 6) % 7;
  const cells = [...Array(gap).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return [...cells, ...Array((7 - (cells.length % 7)) % 7).fill(null)];
}

export function groupByDay(photos: Memory[]): Map<string, Memory[]> {
  const days = new Map<string, Memory[]>();
  for (const photo of photos) {
    const key = dayKey(new Date(photo.createdAt));
    days.set(key, [...(days.get(key) ?? []), photo]);
  }
  return days;
}

/** The same day a year, a month and a week ago, leaving out days that do not exist, such as 30 February. */
export function throwbackDays(now = new Date()): { label: string; day: string }[] {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  return [
    { label: 'A year ago today', date: new Date(y - 1, m, d), sameDate: true },
    { label: 'A month ago today', date: new Date(y, m - 1, d), sameDate: true },
    { label: 'A week ago today', date: new Date(y, m, d - 7), sameDate: false },
  ]
    .filter(({ date, sameDate }) => !sameDate || date.getDate() === d)
    .map(({ label, date }) => ({ label, day: dayKey(date) }));
}

/** Last month, or this month for a circle that did not exist yet. */
export function recapMonth(createdAt?: string, now = new Date()): string {
  const current = monthKey(now);
  return createdAt && monthKey(new Date(createdAt)) >= current ? current : shiftMonth(current, -1);
}

const RECAP_PHOTOS = 12;

/** Totals for a month and the photos to play: the most hearted, shown in the order they were taken. */
export function recapOf(photos: Memory[]) {
  return {
    photos: photos.length,
    people: new Set(photos.map((photo) => photo.authorId)).size,
    days: groupByDay(photos).size,
    picks: photos
      .filter((photo) => photo.uri)
      .sort((a, b) => b.hearts - a.hearts)
      .slice(0, RECAP_PHOTOS)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

const shuffle = <T,>(items: T[], random: () => number): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export type Round = { photo: Memory; choices: { id: string; name: string }[] };

/** Rounds of "Who took this?". Empty when there are not two classmates to choose between. */
export function guessRounds(photos: Memory[], myId?: string, rounds = 5, random = Math.random): Round[] {
  const playable = photos.filter((photo) => photo.uri && photo.authorId && photo.authorId !== myId);
  const names = new Map(playable.map((photo) => [photo.authorId!, photo.authorName ?? 'Classmate']));
  if (names.size < 2) return [];
  return shuffle(playable, random)
    .slice(0, rounds)
    .map((photo) => {
      const others = shuffle([...names.keys()].filter((id) => id !== photo.authorId), random).slice(0, 3);
      return {
        photo,
        choices: shuffle([photo.authorId!, ...others], random).map((id) => ({ id, name: names.get(id)! })),
      };
    });
}
