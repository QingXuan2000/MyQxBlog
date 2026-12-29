export type CornerRadius = readonly [number, number];
export type CornerRadii = readonly [CornerRadius, CornerRadius, CornerRadius, CornerRadius];

// Clockwise, starting at the top left. Each corner is a pair of cubics
// with zero curvature at the straight edges and matching curvature midway.
export function g2Path(width: number, height: number, radii: CornerRadii): string {
  const [tl, tr, br, bl] = radii;
  const scale = Math.min(
    1,
    width / (tl[0] + tr[0] || 1),
    width / (bl[0] + br[0] || 1),
    height / (tl[1] + bl[1] || 1),
    height / (tr[1] + br[1] || 1),
  );
  const [a, b, c, d] = radii.map(
    ([x, y]) => [x * scale, y * scale] as const,
  ) as unknown as CornerRadii;
  const point = (x: number, y: number) => `${+x.toFixed(10)} ${+y.toFixed(10)}`;
  const curve = (map: (u: number, v: number) => readonly [number, number]) => {
    const p = (u: number, v: number) => point(...map(u, v));
    return `C${p(1 / 4, 0)} ${p(1 / 2, 0)} ${p(3 / 4, 1 / 4)} C${p(1, 1 / 2)} ${p(1, 3 / 4)} ${p(1, 1)}`;
  };
  return (
    `M${point(a[0], 0)} H${+(width - b[0]).toFixed(10)} ` +
    curve((u, v) => [width - b[0] + b[0] * u, b[1] * v]) +
    ` V${+(height - c[1]).toFixed(10)} ` +
    curve((u, v) => [width - c[0] * v, height - c[1] + c[1] * u]) +
    ` H${+d[0].toFixed(10)} ` +
    curve((u, v) => [d[0] - d[0] * u, height - d[1] * v]) +
    ` V${+a[1].toFixed(10)} ` +
    curve((u, v) => [a[0] * v, a[1] - a[1] * u]) +
    ' Z'
  );
}
