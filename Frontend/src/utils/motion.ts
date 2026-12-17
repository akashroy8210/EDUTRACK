import { Variants, Transition } from 'framer-motion';

// --- Spring Physics Tokens ---
export const transitions: Record<string, Transition> = {
  springSmooth: { type: 'spring', stiffness: 280, damping: 24 },
  springSnappy: { type: 'spring', stiffness: 450, damping: 30 },
  springBouncy: { type: 'spring', stiffness: 500, damping: 18 },
  springGentle: { type: 'spring', stiffness: 180, damping: 22 },
  easeOutCubic: { ease: [0.33, 1, 0.68, 1], duration: 0.5 },
  easeOutExpo: { ease: [0.16, 1, 0.3, 1], duration: 0.7 },
};

// --- Container Stagger Variants ---
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const fastStaggerContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03,
      delayChildren: 0.02,
    },
  },
};

// --- Item Fade/Slide Variants ---
export const itemFadeUp: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(4px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: transitions.springSmooth,
  },
};

export const itemFadeSlideLeft: Variants = {
  hidden: { opacity: 0, x: -16 },
  show: {
    opacity: 1,
    x: 0,
    transition: transitions.springSmooth,
  },
};

export const itemFadeScale: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  show: {
    opacity: 1,
    scale: 1,
    transition: transitions.springSmooth,
  },
};

// --- Universal Card Variants ---
export const motionCardVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: transitions.springSmooth,
  },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.2 } },
};

export const cardInteractiveProps = {
  whileHover: {
    y: -4,
    scale: 1.012,
    boxShadow: '0 16px 32px -8px rgba(0, 0, 0, 0.45), 0 0 24px -4px rgba(99, 102, 241, 0.16)',
    borderColor: 'rgba(99, 102, 241, 0.4)',
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  whileTap: {
    scale: 0.985,
    y: -1,
    transition: { type: 'spring', stiffness: 500, damping: 20 },
  },
};

// --- Page Level Transitions ---
export const pageTransitionVariants: Variants = {
  initial: {
    opacity: 0,
    y: 12,
    filter: 'blur(6px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.35,
      ease: [0.16, 1, 0.3, 1],
      when: 'beforeChildren',
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    filter: 'blur(4px)',
    transition: {
      duration: 0.2,
      ease: [0.7, 0, 0.84, 0],
    },
  },
};

// --- Modal & Drawer Variants ---
export const modalBackdropVariants: Variants = {
  hidden: { opacity: 0, backdropFilter: 'blur(0px)' },
  visible: {
    opacity: 1,
    backdropFilter: 'blur(10px)',
    transition: { duration: 0.25, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    backdropFilter: 'blur(0px)',
    transition: { duration: 0.2, ease: 'easeIn' },
  },
};

export const modalDialogVariants: Variants = {
  hidden: { opacity: 0, scale: 0.92, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 350, damping: 26 },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: { duration: 0.18, ease: 'easeInOut' },
  },
};
