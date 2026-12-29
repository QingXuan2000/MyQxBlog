import { type CornerRadii } from './g2-corners';
import { outlineImage, shadowImage, type ShadowLayer } from './g2-shadow-image';

type Image = ReturnType<typeof outlineImage>;

function rotationDegrees(value: string): number | null {
  if (value === 'none') return 0;
  const parts = value.trim().split(/\s+/);
  const angle = parts.pop()!;
  // Individual rotate may include an axis. Only the Z axis is affine in 2D.
  if (parts.length && parts.join(' ') !== 'z' && parts.join(' ') !== '0 0 1') return null;
  const match = angle.match(/^(-?(?:\d*\.)?\d+)(deg|rad|grad|turn)$/);
  if (!match) return null;
  const unit = { deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 }[
    match[2] as 'deg' | 'rad' | 'grad' | 'turn'
  ];
  return Number(match[1]) * unit;
}

// Recover the border-box transform for 2D transforms, including rotation and skew.
// The viewport bounds account for transform origins and translations.
function viewportMatrix(el: HTMLElement): DOMMatrix | null {
  let matrix = new DOMMatrix();
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.perspective !== 'none') return null;
    const rotate = rotationDegrees(style.rotate);
    const scale = style.scale === 'none' ? [1, 1] : style.scale.split(/\s+/).map(Number);
    if (rotate === null || scale.length > 2 || scale.some((n) => !Number.isFinite(n))) return null;
    const local = new DOMMatrix()
      .rotate(rotate)
      .scale(scale[0], scale[1] ?? scale[0])
      .multiply(style.transform === 'none' ? new DOMMatrix() : new DOMMatrix(style.transform));
    if (!local.is2D) return null;
    matrix = local.multiply(matrix);
  }
  const w = el.offsetWidth,
    h = el.offsetHeight;
  const corners = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => matrix.transformPoint({ x, y }));
  const rect = el.getBoundingClientRect();
  matrix.e = rect.left - Math.min(...corners.map((p) => p.x));
  matrix.f = rect.top - Math.min(...corners.map((p) => p.y));
  return matrix;
}

// Replaced controls cannot host pseudo elements. Paint their exterior focus
// contour separately, without changing their layout or pointer target.
export function createG2FocusOverlay() {
  let surface: HTMLElement | null = null;
  let target: HTMLElement | null = null;
  let pad = 0,
    animation = 0,
    lastPosition = '',
    lastMask = '';
  function clear() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    target?.removeAttribute('data-g2-external-focus');
    target = null;
    surface?.remove();
    surface = null;
    lastPosition = '';
    lastMask = '';
  }
  function position() {
    if (!surface || !target?.isConnected || document.activeElement !== target) {
      clear();
      return;
    }
    const matrix = viewportMatrix(target);
    if (!matrix || !Number.isFinite(matrix.inverse().a)) {
      clear();
      return;
    }
    const surfaceMatrix = matrix.translate(-pad, -pad);
    const key = surfaceMatrix.toString();
    if (key !== lastPosition) {
      surface.style.left = '0px';
      surface.style.top = '0px';
      surface.style.transform = key;
    }
    const inverse = surfaceMatrix.inverse();
    const transform = (m: DOMMatrix) => {
      const t = inverse.multiply(m);
      return 'matrix(' + [t.a, t.b, t.c, t.d, t.e, t.f].join(' ') + ')';
    };
    const masks: string[] = [
      '<rect width="' +
        innerWidth +
        '" height="' +
        innerHeight +
        '" transform="' +
        transform(new DOMMatrix()) +
        '"/>',
    ];
    for (let p = target.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p),
        m = viewportMatrix(p);
      if (!m) continue;
      const path = p.hasAttribute('data-g2-corner') && s.clipPath.match(/^path\("([^"]+)"\)$/)?.[1];
      if (path) masks.push('<path d="' + path + '" transform="' + transform(m) + '"/>');
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const x = s.overflowX === 'visible' ? -100000 : p.clientLeft;
        const y = s.overflowY === 'visible' ? -100000 : p.clientTop;
        const w = s.overflowX === 'visible' ? 200000 : p.clientWidth;
        const h = s.overflowY === 'visible' ? 200000 : p.clientHeight;
        masks.push(
          '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="' +
            w +
            '" height="' +
            h +
            '" transform="' +
            transform(m) +
            '"/>',
        );
      }
    }

    const maskKey = masks.join('');
    if (maskKey !== lastMask) {
      const images = masks.map((path) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${surface!.style.width}" height="${surface!.style.height}">${path}</svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
      });
      surface.style.maskImage = images.join(', ') || 'none';
      surface.style.maskComposite = 'intersect';
      lastMask = maskKey;
    }
    lastPosition = key;
    animation = requestAnimationFrame(position);
  }
  function show(
    el: HTMLElement,
    w: number,
    h: number,
    radii: CornerRadii,
    outlines: { width: number; offset: number; color: string }[],
    shadows: ShadowLayer[] = [],
  ) {
    clear();
    if (!outlines.length && !shadows.length) return;
    const images: Image[] = [
      ...outlines.map((o) => outlineImage(w, h, radii, o.width, o.offset, o.color)),
      ...(shadows.length ? [shadowImage(w, h, radii, shadows)] : []),
    ];
    pad = Math.max(
      ...images.map((i) => (i.width - w) / 2),
      ...images.map((i) => (i.height - h) / 2),
    );
    surface = document.createElement('div');
    surface.className = 'g2-focus-overlay';
    surface.setAttribute('aria-hidden', 'true');
    Object.assign(surface.style, {
      position: 'fixed',
      pointerEvents: 'none',
      zIndex: '2147483647',
      transformOrigin: 'top left',
      width: `${w + 2 * pad}px`,
      height: `${h + 2 * pad}px`,
      backgroundImage: images.map((i) => i.url).join(', '),
      backgroundSize: images.map((i) => `${i.width}px ${i.height}px`).join(', '),
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    });
    target = el;
    el.setAttribute('data-g2-external-focus', '');
    document.body.append(surface);
    position();
  }
  return { show, clear };
}
