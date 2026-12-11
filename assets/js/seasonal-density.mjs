export const SNOWFALL_MULTIPLIERS = Object.freeze({ low: 0.5, normal: 1, high: 2, 'very-high': 5 });
export function normalizeSnowfall(value) {
  return Object.hasOwn(SNOWFALL_MULTIPLIERS, value) ? value : 'normal';
}
export function seasonalParticleCount(width, season, snowfall = 'normal') {
  const normal = Math.max(0, Math.min(70, Math.round(width / 28)));
  const multiplier = season === 'winter' ? SNOWFALL_MULTIPLIERS[normalizeSnowfall(snowfall)] : 1;
  return Math.round(normal * multiplier);
}
