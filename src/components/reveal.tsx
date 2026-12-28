import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Reveal({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        type: "spring",
        bounce: 0.3,
        duration: 0.8,
        delay: index * 0.12,
      }}
    >
      {children}
    </motion.div>
  );
}
