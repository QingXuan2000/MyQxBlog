import { memo } from 'react';
import type { pageIcons } from './pageIcons';

export type Illustration = Exclude<keyof typeof pageIcons, 'post'>;

type Point = [number, number];
export type Figure = {
  lines: number;
  angle: number;
  periodic?: boolean;
  open?: boolean;
  point: (t: number, u: number) => Point;
};

const { sin, cos, PI } = Math;
const turn = 2 * PI;

function polar(radius: number, t: number): Point {
  return [radius * cos(t), radius * sin(t)];
}

function rotate([x, y]: Point, angle: number): Point {
  return [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];
}

// t traces one contour. Varying u across [-1, 1] folds the contours into a surface.
const figures: Record<Illustration, Figure> = {
  home: {
    lines: 26,
    angle: 0.3,
    point: (t, u) => polar(65 + 18 * u + 22 * sin(2 * t + 2 * u), t),
  },
  articles: {
    lines: 20,
    angle: -0.27,
    point: (t, u) => [75 * cos(t) + 23 * u, 40 * sin(t) + 24 * sin(3.3 * cos(t) + u) + 24 * u],
  },
  categories: {
    lines: 20,
    angle: -0.44,
    point: (t, u) => [
      75 * cos(t) + 22 * sin(2 * u),
      25 * sin(t) + 52 * u + 20 * cos(t) * cos(2 * u),
    ],
  },
  tags: {
    lines: 22,
    angle: -0.55,
    point(t, u) {
      const [x, y] = polar(60 + 20 * sin(2 * t + u), t);
      return [x + 6 * u, y + 24 * u];
    },
  },
  archive: {
    lines: 27,
    angle: 0.5,
    point(t, u) {
      const [x, y] = rotate([68 * cos(t), 44 * sin(t)], 1.45 * u);
      return [x, 41 * u + 0.59 * y];
    },
  },
  friends: {
    lines: 18,
    angle: -0.41,
    point: (t, u) => [(75 + 22 * u) * cos(t), 45 * sin(2 * t) + 24 * u * sin(t)],
  },
  about: {
    lines: 35,
    angle: 0,
    periodic: true,
    point: (t, u) => rotate([64 * cos(t) + 18, 37 * sin(t)], PI * u),
  },
  missing: {
    lines: 15,
    angle: -0.36,
    point: (t, u) => [76 * sin(2 * t + 0.17 * u) + 10 * u * cos(t), 60 * sin(3 * t) + 16 * u],
  },
};

function position(x: number, y: number) {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function trace({ lines, angle, periodic, open, point }: Figure) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  const segments = 24;
  const step = turn / segments;
  const paths = Array.from({ length: lines }, (_, i) => {
    const u = (2 * i) / (periodic ? lines : lines - 1) - 1;
    const sample = (t: number) => rotate(point(t, u), angle);

    // Sample a third of a step across each anchor for the cubic Bézier handle.
    // SVG's S command reflects the incoming handle to keep each join smooth.
    let d = '';
    for (let j = 0; j <= segments; j++) {
      const t = (open ? j : j % segments) * step;
      const [x, y] = sample(t);
      const [x0, y0] = sample(t - step / 6);
      const [x1, y1] = sample(t + step / 6);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);

      if (j === 0) {
        d = `M${position(x, y)}C${position(x + (x1 - x0), y + (y1 - y0))}`;
      } else {
        d += `${j === 1 ? ' ' : 'S'}${position(x - (x1 - x0), y - (y1 - y0))} ${position(x, y)}`;
      }
    }
    return open ? d : d + 'Z';
  });
  return { paths, viewBox: `${position(left, top)} ${position(right - left, bottom - top)}` };
}

export const BannerArt = memo(function BannerArt({ kind }: { kind: Illustration }) {
  return <CurveArt figure={figures[kind]} className="banner-art page-content-enter" />;
});

export function CurveArt({ figure, className }: { figure: Figure; className: string }) {
  const { paths, viewBox } = trace(figure);
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio={className === 'post-relief' ? 'none' : 'xMidYMid meet'}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          opacity={0.66 + 0.34 * (i / (paths.length - 1))}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
