'use client';

import React, { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

export interface AnimatedCounterProps {
  value: string | number;
  className?: string;
}

/**
 * Smoothly animates numeric values on initial mount and when the target value
 * actually changes. Unchanged values during background polling do not re-trigger
 * the animation.
 */
export function AnimatedCounter({ value, className = '' }: AnimatedCounterProps) {
  const stringValue = String(value);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();
  const prevNumericRef = useRef<number | null>(null);
  const prevRawRef = useRef<string | null>(null);

  const match = stringValue.match(/^(-?[\d,.]+)(.*)$/);

  useEffect(() => {
    if (!ref.current) return;
    if (!inView) return;

    if (!match) {
      ref.current.textContent = stringValue;
      prevRawRef.current = stringValue;
      return;
    }

    const numericStr = match[1].replace(/,/g, '');
    const target = parseFloat(numericStr);
    const suffix = match[2] || '';
    const hasCommas = match[1].includes(',');
    const decimals = (numericStr.split('.')[1] || '').length;

    if (Number.isNaN(target)) {
      ref.current.textContent = stringValue;
      return;
    }

    const formatNum = (n: number) => {
      const fixed = n.toFixed(decimals);
      if (!hasCommas) return fixed + suffix;
      const [intPart, decPart] = fixed.split('.');
      const withCommas = Number(intPart).toLocaleString('en-US');
      return (decPart !== undefined ? `${withCommas}.${decPart}` : withCommas) + suffix;
    };

    // Skip animation if value hasn't changed or user prefers reduced motion
    if (reduceMotion || prevRawRef.current === stringValue) {
      ref.current.textContent = formatNum(target);
      prevNumericRef.current = target;
      prevRawRef.current = stringValue;
      return;
    }

    const startFrom = prevNumericRef.current !== null ? prevNumericRef.current : 0;
    if (startFrom === target) {
      ref.current.textContent = formatNum(target);
      prevRawRef.current = stringValue;
      return;
    }

    const controls = animate(startFrom, target, {
      duration: prevNumericRef.current !== null ? 0.45 : 0.9,
      ease: 'easeOut',
      onUpdate: (latest) => {
        if (ref.current) {
          ref.current.textContent = formatNum(latest);
        }
      },
      onComplete: () => {
        prevNumericRef.current = target;
        prevRawRef.current = stringValue;
      },
    });

    return () => controls.stop();
  }, [inView, stringValue, reduceMotion, match]);

  return (
    <span ref={ref} className={className}>
      {stringValue}
    </span>
  );
}
