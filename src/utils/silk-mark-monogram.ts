/** Exact Silk Mark monogram path data from the original label design. */
export const SILK_MONOGRAM_PATHS = [
  'M170 176C147 128 132 69 84 47 45 29 18 49 31 81c12 31 61 34 94 34 28 0 37-16 25-32-10-14-40-15-64-5-35 14-55 49-34 75 23 29 75 26 96-8',
  'M170 176c23-48 38-107 86-129 39-18 66 2 53 34-12 31-61 34-94 34-28 0-37-16-25-32 10-14 40-15 64-5 35 14 55 49 34 75-23 29-75 26-96-8',
  'M159 91c-5-34-10-59-27-72-17-13-32-2-27 12 4 12 17 13 25 7',
  'M181 91c5-34 10-59 27-72 17-13 32-2 27 12-4 12-17 13-25 7',
  'M159 93c-1 33 2 62 11 83M181 93c1 33-2 62-11 83',
] as const;

export function silkMonogramSvg(options?: { small?: boolean; className?: string }) {
  const small = options?.small ?? false;
  const className = options?.className ?? (small ? 'monogram monogram--small' : 'monogram');
  // Stroke width is also set in CSS (.monogram g / .monogram--small g).
  const strokeWidth = small ? 9 : 12;
  const paths = SILK_MONOGRAM_PATHS.map((d) => `<path d="${d}" />`).join('');

  return `<svg class="${className}" viewBox="0 0 340 205" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${strokeWidth}">${paths}</g></svg>`;
}
