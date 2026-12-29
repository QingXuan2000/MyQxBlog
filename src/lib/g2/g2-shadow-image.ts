import { g2Path, type CornerRadii } from './g2-corners';

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
}

export function outerShadows(value: string): ShadowLayer[] | null {
  const layers = value.match(/(?:[^,(]|\([^)]*\))+/g) ?? [];
  const result: ShadowLayer[] = [];
  for (const layer of layers) {
    if (layer.includes('inset')) return null;
    const color = layer.match(/(?:rgba?|hsla?|color|oklch|oklab)\([^)]*\)|#[\da-f]+/i)?.[0];
    const lengths =
      color &&
      layer
        .replace(color, '')
        .match(/-?(?:\d*\.)?\d+px/g)
        ?.map(parseFloat);
    if (!color || !lengths || lengths.length < 2 || lengths.length > 4) return null;
    const [x, y, blur = 0, spread = 0] = lengths;
    result.push({ x, y, blur, spread, color });
  }
  return result.length ? result : null;
}

// Render shadows independently of the surface so clipping never cuts them off.
export function shadowImage(w: number, h: number, radii: CornerRadii, layers: ShadowLayer[]) {
  const pad = Math.ceil(
    Math.max(
      ...layers.map(
        (s) => Math.max(Math.abs(s.x), Math.abs(s.y)) + 2 * s.blur + Math.abs(s.spread),
      ),
    ) + 2,
  );
  const width = w + 2 * pad,
    height = h + 2 * pad;
  const filters = layers
    .map((s, i) => {
      const color = s.color.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      return `<filter id="f${i}" filterUnits="userSpaceOnUse" x="-${pad}" y="-${pad}" width="${width}" height="${height}">
      <feGaussianBlur in="SourceAlpha" stdDeviation="${s.blur / 2}" result="blur"/>
      <feOffset in="blur" dx="${s.x}" dy="${s.y}" result="offset"/>
      <feFlood flood-color="${color}" result="paint"/><feComposite in="paint" in2="offset" operator="in"/>
    </filter>`;
    })
    .join('');
  const paths = [...layers]
    .reverse()
    .map((layer, i) => {
      const spread = layer.spread;
      const sw = w + 2 * spread,
        sh = h + 2 * spread;
      if (sw <= 0 || sh <= 0) return '';
      // Shape spread explicitly so the shadow boundary keeps G2 joins. SVG
      // morphology uses a rectangular kernel and can introduce new corners.
      const expanded = radii.map(([x, y]) =>
        x && y ? ([Math.max(0, x + spread), Math.max(0, y + spread)] as const) : ([0, 0] as const),
      ) as unknown as CornerRadii;
      return `<g filter="url(#f${layers.length - 1 - i})"><path transform="translate(${-spread} ${-spread})" d="${g2Path(sw, sh, expanded)}" fill="white"/></g>`;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="-${pad} -${pad} ${width} ${height}"><defs>${filters}<mask id="outside" maskUnits="userSpaceOnUse" x="-${pad}" y="-${pad}" width="${width}" height="${height}"><rect x="-${pad}" y="-${pad}" width="${width}" height="${height}" fill="white"/><path d="${g2Path(w, h, radii)}" fill="black"/></mask></defs><g mask="url(#outside)">${paths}</g></svg>`;
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, width, height };
}

// An outline outside the surface, including the CSS outline offset. Both
// boundaries use the same G2 construction as the surface.
export function outlineImage(
  w: number,
  h: number,
  radii: CornerRadii,
  width: number,
  offset: number,
  color: string,
) {
  const pad = Math.ceil(Math.max(0, offset + width)) + 2;
  const expandedPath = (amount: number) => {
    const sw = w + 2 * amount,
      sh = h + 2 * amount;
    if (sw <= 0 || sh <= 0) return '';
    const r = radii.map(([x, y]) =>
      x && y ? ([Math.max(0, x + amount), Math.max(0, y + amount)] as const) : ([0, 0] as const),
    ) as unknown as CornerRadii;
    return `<path transform="translate(${-amount} ${-amount})" d="${g2Path(sw, sh, r)}"`;
  };
  const outer = expandedPath(offset + width),
    inner = expandedPath(offset);
  const paint = color.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const iw = w + 2 * pad,
    ih = h + 2 * pad;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${iw}" height="${ih}" viewBox="-${pad} -${pad} ${iw} ${ih}"><defs><mask id="ring" maskUnits="userSpaceOnUse" x="-${pad}" y="-${pad}" width="${iw}" height="${ih}"><rect x="-${pad}" y="-${pad}" width="${iw}" height="${ih}" fill="white"/>${inner ? `${inner} fill="black"/>` : ''}</mask></defs>${outer ? `${outer} fill="${paint}" mask="url(#ring)"/>` : ''}</svg>`;
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, width: iw, height: ih };
}
