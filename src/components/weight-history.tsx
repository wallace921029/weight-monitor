import dayjs from "dayjs";
import { ChevronRightIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { isEditable, type WeightRecord } from "@/lib/weights";
import { formatChange, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/i18n";

// Days covered by the preview, and rows added at a time on the history page
const RECENT_DAYS = 7;
const PAGE_SIZE = 180;

interface Props {
  records: WeightRecord[];
  onSelect: (date: string) => void;
  // Only the last days, with a link to all records
  preview?: boolean;
}

export function WeightHistory({ records, onSelect, preview }: Props) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const t = useMessages();

  const rows = records
    .map((record, index) => ({
      ...record,
      change: index ? record.weight - records[index - 1].weight : null,
    }))
    .reverse()
    .map((row, order) => ({ ...row, order }));
  const since = dayjs()
    .subtract(RECENT_DAYS - 1, "day")
    .format("YYYY-MM-DD");
  const shown = preview
    ? rows.filter((row) => row.date >= since)
    : rows.slice(0, limit);
  const months = new Map<string, typeof rows>();
  for (const row of shown) {
    const month = row.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), row]);
  }

  return (
    <section className={cn(preview && "border-t pt-8")}>
      {preview && (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">{t.history.title}</h2>
            <span className="text-xs text-muted-foreground">
              {t.history.recent}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t.history.locked}
          </p>
          {shown.length === 0 && (
            <p className="pt-5 pb-2 text-center text-muted-foreground">
              {t.history.noneRecent}
            </p>
          )}
        </>
      )}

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
                    // Rows further down appear together rather than ever later
                    transition: {
                      delay: Math.min(row.order % PAGE_SIZE, 12) * 0.04,
                    },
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

      {preview ? (
        <Link
          to="/history"
          className={buttonVariants({
            variant: "ghost",
            className: "mt-1 h-11 w-full rounded-2xl text-muted-foreground",
          })}
        >
          {t.history.all(rows.length)}
          <ChevronRightIcon />
        </Link>
      ) : (
        rows.length > limit && (
          <Button
            variant="ghost"
            className="mt-1 h-11 w-full rounded-2xl text-muted-foreground"
            onClick={() => setLimit(limit + PAGE_SIZE)}
          >
            {t.history.more}
          </Button>
        )
      )}
    </section>
  );
}
