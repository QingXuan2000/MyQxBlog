// Computed CSS shadows can contain commas inside color functions.
export function outerShadowRing(shadows: string): { width: number; color: string } | null {
  const layers = shadows.match(/(?:[^,(]|\([^)]*\))+/g) ?? [];
  let ring: { width: number; color: string } | null = null;
  for (const layer of layers) {
    if (layer.includes('inset')) continue;
    const color = layer.match(/(?:rgba?|hsla?|color|oklch|oklab)\([^)]*\)|#[\da-f]+/i)?.[0];
    if (!color) continue;
    const lengths = layer
      .replace(color, '')
      .trim()
      .match(/-?(?:\d*\.)?\d+px/g)
      ?.map(parseFloat);
    if (!lengths || lengths.length !== 4) continue;
    const [x, y, blur, spread] = lengths;
    if (x !== 0 || y !== 0 || blur !== 0 || spread <= 0) continue;
    if (!ring || spread >= ring.width) ring = { width: spread, color };
  }
  return ring;
}
