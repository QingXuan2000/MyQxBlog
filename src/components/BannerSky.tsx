import { useEffect, useRef } from 'react';

function SkyContours() {
  const contours = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = contours.current;
    const banner = svg?.closest('.page-banner');
    const title = banner?.querySelector('h1');
    if (!svg || !banner || !title) return;
    const update = () => {
      const range = document.createRange();
      range.selectNodeContents(title);
      const text = range.getBoundingClientRect();
      const box = svg.getBoundingClientRect();
      const x = text.left - box.left + text.width / 2;
      const y = text.top - box.top + text.height / 2;
      const end = Math.min(box.width * 0.8, text.right - box.left);
      svg.style.setProperty('--fade-center', x + 'px ' + y + 'px');
      svg.style.setProperty('--fade-width', text.width * 0.85 + 80 + 'px');
      svg.style.setProperty('--fade-height', text.height * 0.6 + 110 + 'px');
      svg.style.setProperty('--fade-start', end + 'px');
      svg.style.setProperty('--fade-end', end + box.width * 0.23 + 'px');
    };
    const observer = new ResizeObserver(update);
    observer.observe(banner);
    observer.observe(title);
    document.fonts.addEventListener('loadingdone', update);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', update);
    };
  });

  return (
    <svg
      ref={contours}
      className="index-contours"
      viewBox="0 0 900 260"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          vectorEffect="non-scaling-stroke"
          d={`M-10 ${-50 + 10 * i} C210 ${100 + 8 * i} 405 ${-40 + 14 * i} 720 ${-190 + 10 * i} S900 0 980 0`}
        />
      ))}
    </svg>
  );
}

function StarField() {
  const points = [
    [5, 14],
    [13, 21],
    [21, 9],
    [27, 17],
    [38, 12],
    [44, 23],
    [52, 8],
    [58, 16],
    [65, 6],
    [88, 9],
    [96, 18],
    [98, 30],
    [54, 28],
    [49, 37],
    [56, 43],
    [47, 54],
    [52, 62],
    [49, 78],
    [44, 88],
    [37, 81],
    [31, 94],
    [23, 86],
    [15, 91],
    [7, 83],
    [2, 62],
    [2, 32],
    [55, 91],
    [34, 28],
  ];
  return (
    <svg className="index-stars" aria-hidden="true" fill="currentColor">
      {points.map(([x, y], i) => (
        <circle
          key={i}
          cx={`${x}%`}
          cy={`${y}%`}
          r={0.65 + (i % 3) * 0.3}
          opacity={0.42 + (i % 4) * 0.16}
        />
      ))}
    </svg>
  );
}

export function BannerSky() {
  return (
    <>
      <SkyContours />
      <StarField />
    </>
  );
}
