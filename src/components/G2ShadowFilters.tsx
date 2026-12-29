import { Fragment } from 'react';

const shadows = [
  {
    name: 'sm-light',
    layers: [
      [2, 4, 0.08],
      [1, 1, 0.05],
    ],
  },
  {
    name: 'sm-dark',
    layers: [
      [2, 4, 0.25],
      [1, 1, 0.18],
    ],
  },
  {
    name: 'md-light',
    layers: [
      [8, 12, 0.12],
      [2, 2.5, 0.06],
    ],
  },
  {
    name: 'md-dark',
    layers: [
      [10, 14, 0.32],
      [2, 3, 0.2],
    ],
  },
  { name: 'feedback', layers: [[16, 24, 0.2]] },
  {
    name: 'light',
    layers: [
      [18, 27.5, 0.2],
      [4, 6, 0.1],
    ],
  },
  {
    name: 'dark',
    layers: [
      [22, 32, 0.5],
      [5, 8, 0.28],
    ],
  },
] as const;

export function G2ShadowFilters() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: 'absolute', pointerEvents: 'none' }}
    >
      <defs>
        {shadows.map(({ name, layers }) => (
          <filter
            key={name}
            id={`g2-shadow-${name}`}
            x="-100%"
            y="-100%"
            width="300%"
            height="300%"
          >
            {layers.map(([offset, deviation, opacity], i) => (
              <Fragment key={i}>
                <feGaussianBlur in="SourceAlpha" stdDeviation={deviation} result={`blur${i}`} />
                <feOffset in={`blur${i}`} dy={offset} result={`offset${i}`} />
                <feFlood floodColor="black" floodOpacity={opacity} result={`color${i}`} />
                <feComposite
                  in={`color${i}`}
                  in2={`offset${i}`}
                  operator="in"
                  result={`shadow${i}`}
                />
              </Fragment>
            ))}
            <feMerge>
              <feMergeNode in="shadow0" />
              <feMergeNode in="shadow1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        ))}
      </defs>
    </svg>
  );
}
