import { g2Path, type CornerRadii } from './g2-corners';
import { outerShadowRing } from './g2-shadow-ring';
import { outlineImage, outerShadows, shadowImage } from './g2-shadow-image';
import { createG2FocusOverlay } from './g2-focus-overlay';

const excluded =
  'svg, canvas, .brand-mark, .gate-brand, .status-dot, .gate-halo, .typing-dots i, .settings-switch-thumb, .settings-usage-breakdown i, .create-bot-color-option, .create-bot-shape-option, .create-bot-color-option > span, .motion-spotlight, .bot-pinned-badge';
const length = (value: string, extent: number) =>
  value.endsWith('%') ? (parseFloat(value) * extent) / 100 : parseFloat(value) || 0;
const image = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function radius(value: string, w: number, h: number): readonly [number, number] {
  const [x = '0', y = x] = value.split(/\s+/);
  return [length(x, w), length(y, h)];
}

function borderImage(
  w: number,
  h: number,
  radii: CornerRadii,
  widths: number[],
  colors: string[],
  styles?: string[],
): string {
  const [t = 0, r = 0, b = 0, l = 0] = widths;
  const outer = g2Path(w, h, radii);
  const innerW = Math.max(0, w - l - r),
    innerH = Math.max(0, h - t - b);
  const innerR = radii.map(
    ([x, y], i) =>
      [Math.max(0, x - (i === 0 || i === 3 ? l : r)), Math.max(0, y - (i < 2 ? t : b))] as const,
  ) as unknown as CornerRadii;
  const inner =
    innerW && innerH
      ? `<path fill="black" transform="translate(${l} ${t})" d="${g2Path(innerW, innerH, innerR)}"/>`
      : '';
  const polygons = [
    `0,0 ${w},0 ${w / 2},${h / 2}`,
    `${w},0 ${w},${h} ${w / 2},${h / 2}`,
    `${w},${h} 0,${h} ${w / 2},${h / 2}`,
    `0,${h} 0,0 ${w / 2},${h / 2}`,
  ];
  const sides = colors
    .map((color, i) => {
      const width = widths[i] ?? 0;
      if (!width) return '';
      const paint = escapeXml(color);
      if (styles?.[i] === 'dashed' || styles?.[i] === 'dotted') {
        const dash = styles[i] === 'dotted' ? `0 ${width * 3}` : `${width * 6} ${width * 4}`;
        return `<clipPath id="s${i}"><polygon points="${polygons[i]}"/></clipPath><path d="${outer}" fill="none" stroke="${paint}" stroke-width="${width * 2}" stroke-linecap="${styles[i] === 'dotted' ? 'round' : 'butt'}" stroke-dasharray="${dash}" clip-path="url(#s${i})"/>`;
      }
      return `<polygon points="${polygons[i]}" fill="${paint}"/>`;
    })
    .join('');
  return image(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><path fill="white" d="${outer}"/>${inner}</mask></defs><g mask="url(#m)">${sides}</g></svg>`,
  );
}

// Native corner shaping is preferable: it also handles browser-owned parts,
// pseudo elements, shadows and hit testing. This adapter is only used where
// that feature is absent. It covers DOM boxes; platform UI remains native.
export function installG2Fallback(): void {
  if (CSS.supports('corner-shape', 'squircle')) return;
  const tracked = new Set<HTMLElement>();
  const focusOverlay = createG2FocusOverlay();
  let frame = 0;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const resize = new ResizeObserver(schedule);
  const signatures = new WeakMap<HTMLElement, string>();
  const signature = (el: HTMLElement) =>
    Array.from(el.style)
      .filter((key) => /^(border|background|outline|color|--radius)/.test(key))
      .map((key) => `${key}:${el.style.getPropertyValue(key)}`)
      .join(';');
  const observer = new MutationObserver((records) => {
    if (
      records.some((record) => {
        if (
          record.target instanceof HTMLElement &&
          record.target.classList.contains('g2-focus-overlay')
        )
          return false;
        if (
          record.type !== 'attributes' ||
          record.attributeName !== 'style' ||
          !(record.target instanceof HTMLElement)
        )
          return true;
        const value = signature(record.target);
        if (signatures.get(record.target) === value) return false;
        signatures.set(record.target, value);
        return true;
      })
    )
      schedule();
  });
  const observe = () =>
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open', 'data-theme'],
    });
  function update() {
    frame = 0;
    observer.disconnect();
    focusOverlay.clear();
    const next = new Set<HTMLElement>();
    let showFocus: (() => void) | undefined;
    // Remove our overrides before reading the author styles, including hover
    // and responsive values. No layout dimensions are changed by the adapter.
    for (const el of tracked) {
      el.removeAttribute('data-g2-corner');
      el.removeAttribute('data-g2-frame');
      el.removeAttribute('data-g2-static');
      el.removeAttribute('data-g2-outline');
    }
    for (const el of document.querySelectorAll<HTMLElement>('*')) {
      if (!(el instanceof HTMLElement) || el.matches(excluded) || el.closest('.brand-mark, .ba'))
        continue;
      const s = getComputedStyle(el);
      const values = [
        s.borderTopLeftRadius,
        s.borderTopRightRadius,
        s.borderBottomRightRadius,
        s.borderBottomLeftRadius,
      ];
      if (!values.some((v) => parseFloat(v) > 0)) continue;
      const w = el.offsetWidth,
        h = el.offsetHeight;
      if (!w || !h) continue;
      const radii = values.map((v) => radius(v, w, h)) as unknown as CornerRadii;
      if (w === h && radii.every(([x, y]) => x >= w / 2 && y >= h / 2)) continue;
      const widths = [
        s.borderTopWidth,
        s.borderRightWidth,
        s.borderBottomWidth,
        s.borderLeftWidth,
      ].map(parseFloat);
      const colors = [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor];
      const styles = [s.borderTopStyle, s.borderRightStyle, s.borderBottomStyle, s.borderLeftStyle];
      const focusWidth = Math.max(2, parseFloat(s.outlineWidth) || 2);
      const focusColor =
        s.outlineStyle !== 'none'
          ? s.outlineColor
          : s.getPropertyValue('--focus-ring').trim() || s.color;
      const set = (key: string, value: string) => {
        if (el.style.getPropertyValue(key) !== value) el.style.setProperty(key, value);
      };
      set('--g2-corner-path', `path("${g2Path(w, h, radii)}")`);
      set('--g2-border-image', borderImage(w, h, radii, widths, colors, styles));
      set(
        '--g2-focus-image',
        borderImage(w, h, radii, Array(4).fill(focusWidth), Array(4).fill(focusColor)),
      );
      const ring = outerShadowRing(s.boxShadow);
      if (ring) {
        set(
          '--g2-ring-image',
          borderImage(w, h, radii, Array(4).fill(ring.width), Array(4).fill(ring.color)),
        );
        el.setAttribute('data-g2-ring', '');
      } else {
        el.removeAttribute('data-g2-ring');
      }
      set('--g2-original-image', s.backgroundImage);
      set('--g2-original-size', s.backgroundSize);
      set('--g2-original-position', s.backgroundPosition);
      set('--g2-original-repeat', s.backgroundRepeat);
      set('--g2-original-origin', s.backgroundOrigin);
      set('--g2-original-clip', s.backgroundClip);
      const shadows = outerShadows(s.boxShadow);
      const canFrame =
        shadows &&
        /^(DIV|SECTION|ASIDE|ARTICLE|BUTTON|SPAN)$/.test(el.tagName) &&
        s.display !== 'inline' &&
        s.overflowX === 'visible' &&
        s.overflowY === 'visible' &&
        s.backgroundImage === 'none' &&
        s.pointerEvents !== 'none' &&
        (s.position !== 'static' ||
          !Array.from(el.querySelectorAll('*')).some((child) =>
            ['absolute', 'fixed', 'sticky'].includes(getComputedStyle(child).position),
          )) &&
        ['::before', '::after'].every((pseudo) =>
          ['none', 'normal'].includes(getComputedStyle(el, pseudo).content),
        );
      if (canFrame && shadows) {
        const shadow = shadowImage(w, h, radii, shadows);
        set('--g2-shadow-image', shadow.url);
        set('--g2-shadow-size', `${shadow.width}px ${shadow.height}px`);
        set('--g2-surface-color', s.backgroundColor);
        set('--g2-backdrop-filter', s.backdropFilter || 'none');
        set(
          '--g2-border-inset',
          `-${s.borderTopWidth} -${s.borderRightWidth} -${s.borderBottomWidth} -${s.borderLeftWidth}`,
        );
        if (s.position === 'static') el.setAttribute('data-g2-static', '');
        el.setAttribute('data-g2-frame', '');
        if (el.matches(':focus-visible') && s.outlineStyle !== 'none') {
          const width = parseFloat(s.outlineWidth) || 0;
          if (width > 0) {
            const outline = outlineImage(
              w,
              h,
              radii,
              width,
              parseFloat(s.outlineOffset) || 0,
              s.outlineColor,
            );
            set('--g2-outline-image', outline.url);
            set('--g2-outline-size', `${outline.width}px ${outline.height}px`);
            el.setAttribute('data-g2-outline', '');
          }
        }
      }
      if (!canFrame && el === document.activeElement) {
        const outlines =
          s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
            ? [
                {
                  width: parseFloat(s.outlineWidth),
                  offset: parseFloat(s.outlineOffset) || 0,
                  color: s.outlineColor,
                },
              ]
            : [];
        const visibleShadows = shadows?.filter((sh) => sh.x || sh.y || sh.blur || sh.spread) ?? [];
        if (outlines.length || visibleShadows.length) {
          showFocus = () => focusOverlay.show(el, w, h, radii, outlines, visibleShadows);
        }
      }
      el.setAttribute('data-g2-corner', '');
      if (el === document.activeElement && (s.boxShadow !== 'none' || s.outlineStyle !== 'none')) {
        el.setAttribute('data-g2-focus', '');
      } else {
        el.removeAttribute('data-g2-focus');
      }
      next.add(el);
      if (!tracked.has(el)) resize.observe(el);
    }
    for (const el of tracked) if (!next.has(el)) resize.unobserve(el);
    tracked.clear();
    for (const el of next) tracked.add(el);
    showFocus?.();
    observe();
  }
  window.addEventListener('resize', schedule);
  let settle = 0;
  const interaction = () => {
    schedule();
    clearTimeout(settle);
    // Read the final author styles after transitions. Listening to every
    // transitionend also catches transitions caused by our own overrides.
    settle = window.setTimeout(schedule, 350);
  };
  for (const event of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
    document.addEventListener(event, interaction, true);
  }
  observe();
  schedule();
}
