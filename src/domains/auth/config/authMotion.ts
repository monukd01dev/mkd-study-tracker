/**
 * Shared Framer Motion presets for Auth and Cloud Sync UI (0.18s–0.24s, easeOut).
 * Every helper degrades cleanly to instant opacity fade under prefers-reduced-motion.
 */

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function getOverlayMotion(reduced: boolean | null) {
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: reduced ? 0.01 : 0.18, ease: EASE_OUT },
  };
}

export function getPanelMotion(reduced: boolean | null) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.01 },
    };
  }
  return {
    initial: { opacity: 0, y: 14, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 10, scale: 0.98 },
    transition: { duration: 0.22, ease: EASE_OUT },
  };
}

export function getTabCrossfadeMotion(reduced: boolean | null) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.01 },
    };
  }
  return {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    transition: { duration: 0.18, ease: EASE_OUT },
  };
}

export function getErrorMotion(reduced: boolean | null) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.01 },
    };
  }
  return {
    initial: { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    transition: { duration: 0.18, ease: EASE_OUT },
  };
}

export function getPillTransition(reduced: boolean | null) {
  return reduced ? { duration: 0 } : { duration: 0.22, ease: EASE_OUT };
}
