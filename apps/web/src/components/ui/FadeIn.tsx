"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

type FadeInProps = {
  children: ReactNode;
  className?: string;
  /** Remount key — change when content identity changes (e.g. page cursor). */
  motionKey?: string;
} & Omit<HTMLMotionProps<"div">, "children">;

/**
 * Leaf fade for table bodies and panels. Skips animation when the user prefers reduced motion.
 */
export function FadeIn({ children, className, motionKey, ...props }: FadeInProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    return (
      <div key={motionKey} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      key={motionKey}
      className={className}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
