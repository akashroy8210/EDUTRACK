import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface TextRevealProps {
  text: string;
  className?: string;
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span';
  stagger?: number;
  duration?: number;
  delay?: number;
  type?: 'chars' | 'words';
}

export const TextReveal: React.FC<TextRevealProps> = ({
  text,
  className = '',
  tag: Tag = 'h1',
  stagger = 0.025,
  duration = 0.6,
  delay = 0.1,
  type = 'chars',
}) => {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const elements = el.querySelectorAll('.text-reveal-unit');
    if (!elements.length) return;

    const tween = gsap.fromTo(
      elements,
      {
        opacity: 0,
        y: 18,
        filter: 'blur(4px)',
      },
      {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration,
        stagger,
        delay,
        ease: 'power3.out',
      }
    );

    return () => {
      tween.kill();
    };
  }, [text, stagger, duration, delay, type]);

  if (type === 'words') {
    const words = text.split(' ');
    return (
      <Tag ref={containerRef as any} className={`inline-flex flex-wrap gap-x-1.5 ${className}`}>
        {words.map((word, i) => (
          <span key={i} className="text-reveal-unit inline-block">
            {word}
          </span>
        ))}
      </Tag>
    );
  }

  // Chars split
  const chars = Array.from(text);
  return (
    <Tag ref={containerRef as any} className={`inline-flex flex-wrap overflow-hidden ${className}`}>
      {chars.map((char, i) => (
        <span
          key={i}
          className="text-reveal-unit inline-block"
          style={{ whiteSpace: char === ' ' ? 'pre' : 'normal' }}
        >
          {char}
        </span>
      ))}
    </Tag>
  );
};

export default TextReveal;
