import type { Transition, Variants } from "motion/react";

/** Snappy UI spring — buttons, pills, toggles. */
export const snappySpring: Transition = {
  type: "spring",
  stiffness: 450,
  damping: 32,
  mass: 0.8,
};

/** Alias for base navbar and bento components. */
export const snappy: Transition = snappySpring;

/** Fluid layout morph — panels, tabs, shared element transitions. */
export const layoutSpring: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 30,
};

/** Alias for base navbar and bento components. */
export const fluid: Transition = layoutSpring;

/** Gentle spring for softer entrances and overlays. */
export const softSpring: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const easeOut = [0.23, 1, 0.32, 1] as const;
export const easeInOut = [0.77, 0, 0.175, 1] as const;

export const press = { scale: 0.97 } as const;
export const subtlePress = { scale: 0.985 } as const;

export const enter = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

export const stageContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.09, delayChildren: 0.04 },
  },
};

export const stageItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: easeOut },
  },
};

export const durations = {
  instant: 0.12,
  fast: 0.18,
  normal: 0.24,
  modal: 0.36,
};
