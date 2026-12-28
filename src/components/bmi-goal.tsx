import { CheckIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/animated-number";
import { nextBmiGoal } from "@/lib/bmi";
import { formatWeight } from "@/lib/format";
import { useMessages } from "@/lib/i18n";

export function BmiGoal({ weight, height }: { weight: number; height: number }) {
  const t = useMessages();
  const { bmi, goal, target, change } = nextBmiGoal(weight, height);
  const text = t.bmi.goal(change < 0, goal);
  const Icon =
    change === 0 ? CheckIcon : change < 0 ? TrendingDownIcon : TrendingUpIcon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", bounce: 0.5, delay: 0.8 }}
      className="mt-6 flex flex-col items-center text-center"
    >
        <p className="font-medium">
          <Icon className="mr-1.5 inline size-4 text-line" />
          {change === 0 ? (
            t.bmi.reached
          ) : (
            <>
              {text.before}{" "}
              <strong className="text-2xl font-extrabold text-line italic tabular-nums">
                <AnimatedNumber value={Math.abs(change)} />
              </strong>{" "}
              {text.after}
            </>
          )}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {t.bmi.target(formatWeight(target), bmi)}
        </p>
    </motion.div>
  );
}
