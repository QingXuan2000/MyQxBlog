import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';

export function Spotlight({ size = 220 }: { size?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const x = useSpring(0, { stiffness: 350, damping: 35 });
  const y = useSpring(0, { stiffness: 350, damping: 35 });
  const left = useTransform(x, (value) => value - size / 2);
  const top = useTransform(y, (value) => value - size / 2);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent || reduced) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const bounds = parent.getBoundingClientRect();
      x.set(event.clientX - bounds.left);
      y.set(event.clientY - bounds.top);
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const bounds = parent.getBoundingClientRect();
      x.jump(event.clientX - bounds.left);
      y.jump(event.clientY - bounds.top);
      setHovered(true);
    };
    const leave = () => setHovered(false);
    parent.addEventListener('pointerenter', enter);
    parent.addEventListener('pointermove', move);
    parent.addEventListener('pointerleave', leave);
    return () => {
      parent.removeEventListener('pointerenter', enter);
      parent.removeEventListener('pointermove', move);
      parent.removeEventListener('pointerleave', leave);
    };
  }, [reduced, x, y]);

  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      className="motion-spotlight"
      style={{ width: size, height: size, left, top }}
      animate={{ opacity: hovered && !reduced ? 1 : 0 }}
      transition={{ duration: 0.2 }}
    />
  );
}
