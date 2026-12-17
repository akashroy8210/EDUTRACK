import React, { ReactNode, useRef } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface MotionCardProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  className?: string;
  glowColor?: string;
  enableTilt?: boolean;
  enableHover?: boolean;
}

export const MotionCard: React.FC<MotionCardProps> = ({
  children,
  className = '',
  glowColor = 'rgba(99, 102, 241, 0.15)',
  enableTilt = false,
  enableHover = true,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const hoverProps = enableHover
    ? {
        whileHover: {
          y: -4,
          scale: 1.008,
          borderColor: 'rgba(99, 102, 241, 0.35)',
          boxShadow: `0 14px 30px -6px rgba(0,0,0,0.5), 0 0 20px -3px ${glowColor}`,
          transition: { type: 'spring' as const, stiffness: 380, damping: 24 },
        },
        whileTap: {
          scale: 0.99,
          y: -1,
          transition: { type: 'spring' as const, stiffness: 450, damping: 20 },
        },
      }
    : {};

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ type: 'spring' as const, stiffness: 300, damping: 25 }}
      {...hoverProps}
      className={`relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md transition-colors ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

export default MotionCard;
