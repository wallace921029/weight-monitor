import dayjs from "dayjs";
import { ChevronRightIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { isEditable, type WeightRecord } from "@/lib/weights";
import { formatChange, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/i18n";

const PAGE_SIZE = 14;

interface Props {
  records: WeightRecord[];
  onSelect: (date: string) => void;
}

export function WeightHistory({ records, onSelect }: Props) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const t = useMessages();

  const rows = records
    .map((record, index) => ({
      ...record,
      change: index ? record.weight - records[index - 1].weight : null,
    }))
    .reverse()
    .map((row, order) => ({ ...row, order }));
  const months = new Map<string, typeof rows>();
  for (const row of rows.slice(0, limit)) {
    const month = row.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), row]);
  }

  return (
    <section className="border-t pt-8 lg:border-0 lg:pt-0">
      <h2 className="text-base font-semibold">{t.history.title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {t.history.locked}
      </p>

      {[...months].map(([month, items]) => (
        <div key={month}>
          <h3 className="pt-5 pb-1 text-xs font-medium text-muted-foreground">
            {dayjs(month).format(t.date.month)}
          </h3>
          <ul className="divide-y">
            <AnimatePresence>
              {items.map((row) => (
                <motion.li
                  key={row.date}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{
                    opacity: 1,
                    x: 0,
                    transition: { delay: (row.order % PAGE_SIZE) * 0.04 },
                  }}
                  exit={{ opacity: 0, x: 80, height: 0, overflow: "hidden" }}
                >
                <motion.button
                  whileTap={isEditable(row.date) ? { scale: 0.96 } : undefined}
                  type="button"
                  disabled={!isEditable(row.date)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-lg py-2 text-left transition-colors outline-none enabled:hover:bg-muted enabled:active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={() => onSelect(row.date)}
                >
                  <span className="flex w-9 shrink-0 flex-col items-center">
                    <span className="text-base leading-tight font-semibold tabular-nums">
                      {dayjs(row.date).date()}
                    </span>
                    <span className="text-[0.65rem] text-muted-foreground">
                      {dayjs(row.date).format("ddd")}
                    </span>
                  </span>
                  <span className="flex-1 text-lg font-semibold tabular-nums">
                    {formatWeight(row.weight)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      kg
                    </span>
                  </span>
                  {row.change !== null && (
                    <span
                      className={cn(
                        "text-sm font-medium text-muted-foreground tabular-nums",
                        row.change < 0 && "text-loss",
                        row.change > 0 && "text-gain",
                      )}
                    >
                      {formatChange(row.change)}
                    </span>
                  )}
                  <ChevronRightIcon
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground/60",
                      !isEditable(row.date) && "invisible",
                    )}
                  />
                </motion.button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      ))}

      {rows.length > limit && (
        <Button
          variant="ghost"
          className="mt-1 h-11 w-full rounded-2xl text-muted-foreground"
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          {t.history.more}
        </Button>
      )}
    </section>
  );
}
