import { memo } from 'react';
import { CurveArt, type Figure } from './BannerArt';

const { cos, sin } = Math;
type Wave = (t: number, u: number, twist: number) => number;

// Every strand spans the same horizontal interval so it reaches the card edge.
const bell = (x: number) => Math.exp(-x * x);
const waves: Wave[] = [
  // Nested arches
  (t, u, k) => 14 * u - (34 + 9 * u) * sin(t / 2 + k * 0.4),
  // Staggered terraces
  (t, u, k) =>
    13 * u -
    16 * Math.tanh(2.5 * (t - 2 + k + 0.55 * u)) -
    16 * Math.tanh(2.5 * (t - 4.6 + k - 0.55 * u)),
  // Twisted ribbon
  (t, u, k) => 33 * u * cos(1.18 * t + k) + 9 * sin(t + 1.3 * u),
  // Expanding ripples
  (t, u, k) => 10 * u + (4 + 4 * t) * sin(2.6 * t + 0.7 * u + k),
  // Curved fan
  (t, u, k) => 12 * cos(0.75 * t + k) + u * (4 + 0.95 * t * t) + 10 * u * u * sin(t / 2),
  // Single drifting crest
  (t, u, k) => 12 * u - (46 - 10 * u) * bell((t - 3.8 - k - 0.7 * u) / (1.05 + 0.3 * u)),
  // Twin ridges
  (t, u, k) =>
    14 * u - (32 + 14 * u) * bell((t - 2.3 + k) / 0.72) - (32 - 14 * u) * bell((t - 4.8 + k) / 0.9),
  // Increasing frequency
  (t, u, k) => 20 * sin(0.36 * t * t + k + 0.85 * u) + 11 * u,
];

function postSeed(id: string) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function postFigure(seed: number): Figure {
  const wave = waves[seed % waves.length];
  const twist = ((Math.floor(seed / waves.length) % 6) - 2.5) * 0.24;
  return { lines: 16, angle: 0, open: true, point: (t, u) => [30 * t, wave(t, u, twist)] };
}

function WaveDetails({ seed }: { seed: number }) {
  const phase = ((seed % 360) * Math.PI) / 180;
  const height = (x: number, i: number) => 44 + 20 * sin(x / 62 + phase + i * 0.14) + (i - 2) * 4;
  return (
    <svg
      className="wave-details"
      viewBox="0 0 320 88"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="currentColor"
          strokeWidth=".65"
          opacity={i === 4 ? 0.85 : 0.42}
          strokeDasharray={i === 4 ? '1 4' : undefined}
          d={Array.from(
            { length: 65 },
            (_, j) => `${j ? 'L' : 'M'}${5 * j} ${height(5 * j, i).toFixed(1)}`,
          ).join('')}
        />
      ))}
      {Array.from({ length: 36 }, (_, i) => {
        const x = 14 + ((i * 119 + seed) % 303);
        const y = i % 8 ? 8 + ((i * 47 + seed) % 74) : height(x, 4);
        return (
          <circle key={i} cx={x} cy={y.toFixed(1)} r={i % 8 ? 0.85 : 1.8} fill="currentColor" />
        );
      })}
    </svg>
  );
}

export const PostRelief = memo(function PostRelief({
  id,
  className = 'post-relief',
}: {
  id: string;
  className?: string;
}) {
  const seed = postSeed(id);
  return (
    <>
      {className === 'post-relief' && <WaveDetails seed={seed} />}
      <CurveArt figure={postFigure(seed)} className={className} />
    </>
  );
});
