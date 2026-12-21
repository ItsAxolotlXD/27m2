export function getTabSlideMotionProps(reduceMotion: boolean) {
  if (reduceMotion) {
    return {
      initial: false as const,
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0 },
    };
  }
  return {
    initial: { opacity: 0, y: 52 },
    animate: { opacity: 1, y: 0 },
    exit: {
      opacity: 0,
      y: -10,
      transition: { duration: 0.11, ease: [0.4, 0, 1, 1] as const },
    },
    transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] as const },
  };
}
