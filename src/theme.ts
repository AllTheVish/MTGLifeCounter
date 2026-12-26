import { Badge, Counter } from './game';

export const colors = {
  background: '#101216',
  surface: '#1d2128',
  surfaceRaised: '#2b313b',
  text: '#ffffff',
  textMuted: '#b4bcc8',
  accent: '#f2c14e',
  onAccent: '#1a1503',
  danger: '#ff8a80',
  onDanger: '#2b0503',
};

/** All are dark enough for white text. Saved games store the position, so only add to the end. */
export const playerColors = [
  '#a3312f', '#1f5fa8', '#2b7440', '#6d3f9c', '#96560f', '#0f6d73', '#b0306f', '#56616f',
];
export const playerColorNames = [
  'Red', 'Blue', 'Green', 'Purple', 'Orange', 'Teal', 'Pink', 'Gray',
];

/** Shown on the sheet in this order, and on panels only once a player has some. */
export const counters: Record<Counter, { name: string; icon: string }> = {
  poison: { name: 'Poison', icon: '☠️' },
  rad: { name: 'Rad', icon: '☢️' },
  energy: { name: 'Energy', icon: '⚡' },
  experience: { name: 'Experience', icon: '⭐' },
};

export const badges: Record<Badge, { name: string; icon: string }> = {
  monarch: { name: 'Monarch', icon: '👑' },
  initiative: { name: 'Initiative', icon: '🏰' },
};
