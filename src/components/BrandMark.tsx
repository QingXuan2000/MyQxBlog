interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 28, className }: BrandMarkProps) {
  return (
    <svg
      className={className ? `qx-brand-emblem ${className}` : 'qx-brand-emblem'}
      width={size}
      height={size}
      viewBox="0 -6 132 132"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M60 110A50 50 0 1 1 110 60V75.76A3 3 0 0 1 104.88 77.88L89.82 62.82A16 16 0 0 1 85.46 54.74A26 26 0 1 0 56.96 85.82A16 16 0 0 1 66.40 90.40L80.88 104.88A3 3 0 0 1 78.76 110Z" />
      <path d="M48.88 63.88C59.88 52.88 73 57 84 68L120.88 104.88A3 3 0 0 1 118.76 110H106.94A24 24 0 0 1 89.97 102.97L67 80C61 74 55 70.4 50.05 68.85A3 3 0 0 1 48.88 63.88Z" />
    </svg>
  );
}
