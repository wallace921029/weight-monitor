import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { BMI_CATEGORIES, bmiCategory } from "@/lib/bmi";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/i18n";

const SCALE_MIN = BMI_CATEGORIES[0].from;
const SCALE_SIZE = BMI_CATEGORIES.at(-1)!.to - SCALE_MIN;
const RADIUS = 84;

const fraction = (bmi: number) =>
  Math.min(1, Math.max(0, (bmi - SCALE_MIN) / SCALE_SIZE));

// A point on the half circle, from 0 on the left to 1 on the right
const point = (at: number, radius: number) => ({
  x: 100 - radius * Math.cos(Math.PI * at),
  y: 100 - radius * Math.sin(Math.PI * at),
});

function arc(from: number, to: number) {
  const start = point(from, RADIUS);
  const end = point(to, RADIUS);
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}`;
}

export function BmiGauge({ bmi }: { bmi: number }) {
  const t = useMessages();
  const category = bmiCategory(bmi);
  const reducedMotion = useReducedMotion();
  const progress = useMotionValue(0);
  const x = useTransform(progress, (at) => point(at, RADIUS).x);
  const y = useTransform(progress, (at) => point(at, RADIUS).y);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(fraction(bmi));
      return;
    }
    const animation = animate(progress, fraction(bmi), {
      type: "spring",
      bounce: 0.35,
      duration: 1.8,
      delay: 0.5,
    });
    return () => animation.stop();
  }, [bmi, progress, reducedMotion]);

  return (
    <div className="relative mx-auto mt-2 max-w-72">
      <svg viewBox="0 0 200 110" className="w-full overflow-visible" aria-hidden>
        {BMI_CATEGORIES.map((item, index) => (
          <motion.path
            key={item.key}
            d={arc(fraction(item.from) + 0.006, fraction(item.to) - 0.006)}
            fill="none"
            strokeWidth={12}
            className={cn(
              item.stroke,
              item.key !== category.key && "opacity-30",
            )}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.2 + index * 0.18, duration: 0.5 }}
          />
        ))}
        {BMI_CATEGORIES.slice(1).map((item) => (
          <text
            key={item.key}
            {...point(fraction(item.from), 66)}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-muted-foreground text-[9px] tabular-nums"
          >
            {item.from}
          </text>
        ))}
        <motion.circle
          r={8}
          cx={x}
          cy={y}
          strokeWidth={4}
          className="fill-foreground stroke-background"
        />
      </svg>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1">
        <p className="text-5xl leading-none font-extrabold italic tracking-tight tabular-nums">
          <AnimatedNumber value={bmi} />
        </p>
        <motion.span
          key={category.key}
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", bounce: 0.6, delay: 0.9 }}
          className={cn(
            "rounded-full px-3 py-0.5 text-sm font-medium",
            category.badge,
          )}
        >
          {t.bmi.categories[category.key]}
        </motion.span>
      </div>
    </div>
  );
}
