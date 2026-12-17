import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  formatter?: (val: number) => string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 1.2,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  formatter,
}) => {
  const countRef = useRef<HTMLSpanElement>(null);
  const prevValRef = useRef<number>(0);

  useEffect(() => {
    const el = countRef.current;
    if (!el) return;

    const startVal = prevValRef.current;
    const obj = { val: startVal };

    const tween = gsap.to(obj, {
      val: value,
      duration,
      ease: 'power3.out',
      onUpdate: () => {
        if (!el) return;
        const currentVal = decimals > 0 ? obj.val.toFixed(decimals) : Math.round(obj.val).toString();
        const displayVal = formatter ? formatter(obj.val) : `${prefix}${currentVal}${suffix}`;
        el.textContent = displayVal;
      },
    });

    prevValRef.current = value;

    return () => {
      tween.kill();
    };
  }, [value, duration, decimals, prefix, suffix, formatter]);

  return (
    <span
      ref={countRef}
      className={`font-mono font-bold tracking-tight inline-block ${className}`}
    >
      {formatter ? formatter(value) : `${prefix}${value.toFixed(decimals)}${suffix}`}
    </span>
  );
};

export default AnimatedCounter;
