import { CrownIcon } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/animated-number";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/i18n";

// In ranking order; the winner is shown in the middle
const places = [
  {
    height: 112,
    order: "order-2",
    avatar: "size-16 text-2xl ring-primary",
    pillar: "bg-primary text-primary-foreground",
  },
  {
    height: 80,
    order: "order-1",
    avatar: "size-12 text-lg ring-primary/50",
    pillar: "bg-primary/35",
  },
  {
    height: 56,
    order: "order-3",
    avatar: "size-12 text-lg ring-primary/25",
    pillar: "bg-primary/18",
  },
];

interface Props {
  leaders: { nickname: string; value: number }[];
  unit: string;
  signed: boolean;
}

export function Podium({ leaders, unit, signed }: Props) {
  const t = useMessages();

  return (
    <ol
      aria-label={t.plaza.top}
      className="grid grid-cols-3 items-end gap-1"
    >
      {leaders.map(({ nickname, value }, index) => {
        const place = places[index];
        const delay = 0.2 + (leaders.length - 1 - index) * 0.3;

        return (
          <motion.li
            layout
            key={nickname}
            className={cn("flex min-w-0 flex-col items-center", place.order)}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", bounce: 0.45, delay }}
          >
            {index === 0 && (
              <motion.span
                aria-hidden="true"
                animate={{ y: [0, -5, 0], rotate: [-8, 8, -8] }}
                transition={{ duration: 2.4, repeat: Infinity }}
              >
                <CrownIcon className="mb-1 size-7 fill-bmi-over text-bmi-over" />
              </motion.span>
            )}
            <UserAvatar name={nickname} className={cn("ring-2", place.avatar)} />
            <p className="mt-2 w-full truncate text-center text-sm font-medium">
              {nickname}
            </p>
            <p
              className={cn(
                "text-lg font-extrabold italic tabular-nums",
                signed && value < 0 && "text-loss",
                signed && value > 0 && "text-gain",
              )}
            >
              <AnimatedNumber value={value} signed={signed} />
              <span className="ml-0.5 text-xs font-normal text-muted-foreground">
                {unit}
              </span>
            </p>
            <motion.div
              className={cn(
                "mt-1 flex w-full items-start justify-center rounded-t-3xl pt-2 text-4xl font-extrabold italic",
                place.pillar,
              )}
              initial={{ height: 0 }}
              animate={{ height: place.height }}
              transition={{ type: "spring", bounce: 0.4, duration: 1, delay }}
            >
              {index + 1}
            </motion.div>
          </motion.li>
        );
      })}
    </ol>
  );
}
