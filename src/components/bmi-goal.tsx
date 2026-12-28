import { CheckIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/animated-number";
import { nextBmiGoal } from "@/lib/bmi";
import { formatWeight } from "@/lib/format";

export function BmiGoal({ weight, height }: { weight: number; height: number }) {
  const { bmi, name, target, change } = nextBmiGoal(weight, height);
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
            "已达到健康区间中值，继续保持"
          ) : (
            <>
              再{change < 0 ? "减" : "增"}{" "}
              <strong className="text-2xl font-extrabold text-line italic tabular-nums">
                <AnimatedNumber value={Math.abs(change)} />
              </strong>{" "}
              kg {name === "健康中值" ? "到达" : "进入"}
              {name}
            </>
          )}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          目标 {formatWeight(target)} kg · BMI {bmi}
        </p>
    </motion.div>
  );
}
