export type TextileColor = {
  name: string;
  /** Solid hex, or a CSS-like conic gradient string for Multi-color. */
  swatch: string;
};

export const TEXTILE_COLORS: TextileColor[] = [
  { name: 'Terracotta', swatch: '#B8543A' },
  { name: 'Crimson Red', swatch: '#B91C1C' },
  { name: 'Maroon', swatch: '#6E1D2A' },
  { name: 'Haldi Gold', swatch: '#D4AF37' },
  { name: 'Emerald Green', swatch: '#047857' },
  { name: 'Royal Blue', swatch: '#1D4ED8' },
  { name: 'Ivory', swatch: '#FFFFF0' },
  { name: 'Rani Pink', swatch: '#D81B60' },
  { name: 'Magenta', swatch: '#A21CAF' },
  { name: 'Coral', swatch: '#F06449' },
  { name: 'Peach', swatch: '#F6B89E' },
  { name: 'Rust Orange', swatch: '#C2410C' },
  { name: 'Mustard Yellow', swatch: '#CA8A04' },
  { name: 'Bottle Green', swatch: '#14532D' },
  { name: 'Mint Green', swatch: '#6EE7B7' },
  { name: 'Sage Green', swatch: '#84A98C' },
  { name: 'Navy Blue', swatch: '#1E3A5F' },
  { name: 'Peacock Teal', swatch: '#0F766E' },
  { name: 'Sky Blue', swatch: '#38BDF8' },
  { name: 'Purple', swatch: '#6D28D9' },
  { name: 'Plum', swatch: '#581C87' },
  { name: 'Lavender', swatch: '#C4B5FD' },
  { name: 'Off-White', swatch: '#F5F2EB' },
  { name: 'Pure White', swatch: '#FFFFFF' },
  { name: 'Beige', swatch: '#D6C7B2' },
  { name: 'Cream', swatch: '#F3E5AB' },
  { name: 'Copper', swatch: '#B87333' },
  { name: 'Silver Grey', swatch: '#9CA3AF' },
  { name: 'Charcoal Black', swatch: '#1F2937' },
  {
    name: 'Multi-color',
    swatch: 'conic-gradient(#C83E3B, #E0B238, #1A8754, #2B4C8C, #8E3A59, #C83E3B)',
  },
];

export const TEXTILE_COLOR_QUICK_PICKS = TEXTILE_COLORS.slice(0, 7);

export const MULTI_COLOR_STOPS = [
  '#C83E3B',
  '#E0B238',
  '#1A8754',
  '#2B4C8C',
  '#8E3A59',
  '#C83E3B',
] as const;

export function isGradientSwatch(swatch: string) {
  return swatch.startsWith('conic-gradient');
}
