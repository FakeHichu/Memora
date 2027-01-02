import { catColors } from '@/constants/theme';

/** The cat as plain SVG text, because Android widgets cannot run the animated one in components/cat. */
export type WidgetCat = 'awake' | 'asleep' | 'happy' | 'wave';

const { fur, ear, eye, nose, whisker, camera, lens } = catColors;
const line = (d: string, color: string, width: number) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const shape = (d: string, edge: string) =>
  `<path d="${d}" fill="${fur}" stroke="${edge}" stroke-width="1.5" stroke-linejoin="round"/>`;

function asleep(edge: string) {
  const tail = 'M102 101 C94 110 72 110 56 105';
  return [
    shape('M17 104 C14 80 36 68 62 68 C94 68 110 86 106 103 C105 110 100 111 92 111 H28 C21 111 18 110 17 104 Z', edge),
    line(tail, edge, 12),
    line(tail, fur, 9),
    shape('M19 84 L17 62 L36 73 Z M57 84 L60 62 L41 73 Z', edge),
    `<ellipse cx="38" cy="90" rx="23" ry="19" fill="${fur}" stroke="${edge}" stroke-width="1.5"/>`,
    line('M25 90 Q30 95 35 90 M42 90 Q47 95 52 90', eye, 2.4),
    `<path d="M36.5 96 H40.5 L38.5 98.5 Z" fill="${nose}"/>`,
    line('M60 56 H67 L60 64 H67 M76 38 H85 L76 48 H85', whisker, 2.4),
  ].join('');
}

function sitting(pose: 'awake' | 'happy' | 'wave', edge: string) {
  const tail = 'M84 102 C106 102 113 86 105 72 C101 65 94 69 97 75';
  const arm = (x: number) => line(`M${x} 80 V104`, edge, 14) + line(`M${x} 77 V104`, fur, 11);
  const raised = line('M76 80 L97 58', edge, 14) + line('M73 82 L97 58', fur, 11);
  const eyes =
    pose === 'happy'
      ? line('M43 43 Q49 35 55 43 M65 43 Q71 35 77 43', eye, 3)
      : [49, 71]
          .map(
            (x) =>
              `<ellipse cx="${x}" cy="41" rx="6.5" ry="7.5" fill="${eye}"/><ellipse cx="${x}" cy="41" rx="2.8" ry="5.5" fill="${fur}"/><circle cx="${x + 1.6}" cy="38.5" r="1.5" fill="#FFFFFF"/>`,
          )
          .join('');
  return [
    line(tail, edge, 12),
    line(tail, fur, 9),
    shape('M60 54 C40 54 31 82 31 100 C31 108 37 111 46 111 H76 C85 111 91 108 91 100 C91 82 80 54 60 54 Z', edge),
    shape('M36 34 L35 8 L57 22 Z M84 34 L85 8 L63 22 Z', edge),
    `<path d="M41 28 L40 15 L50 23 Z M79 28 L80 15 L70 23 Z" fill="${ear}"/>`,
    `<ellipse cx="60" cy="42" rx="28" ry="23.5" fill="${fur}" stroke="${edge}" stroke-width="1.5"/>`,
    `<path d="M40 27 L55 20.5 L53 30 Z M80 27 L65 20.5 L67 30 Z" fill="${fur}"/>`,
    line('M45 65 Q60 73 75 65', catColors.collar, 4),
    eyes,
    `<path d="M57.5 49.5 H62.5 L60 52.5 Z" fill="${nose}"/>`,
    line('M60 53 Q57 58 53 55.5 M60 53 Q63 58 67 55.5', whisker, 1.6),
    line('M38 49 L24 46 M38 53 L25 55 M82 49 L96 46 M82 53 L95 55', whisker, 1.2),
    `<rect x="51" y="76" width="18" height="15" rx="3" fill="${camera}"/><circle cx="60" cy="83.5" r="5" fill="${lens}"/>`,
    arm(44),
    pose === 'wave' ? raised : arm(76),
  ].join('');
}

export function catSvg(pose: WidgetCat, mode: 'dark' | 'light'): string {
  const edge = catColors.edge[mode];
  const drawing = pose === 'asleep' ? asleep(edge) : sitting(pose, edge);
  const box = pose === 'happy' ? '0 8 120 120' : '0 0 120 120';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${drawing}</svg>`;
}
