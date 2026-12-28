import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { LiquidTabs } from "@/components/liquid-tabs";
import { Podium } from "@/components/podium";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { UserAvatar } from "@/components/user-avatar";
import { bmiCategory } from "@/lib/bmi";
import { formatChange, formatDay, formatWeight } from "@/lib/format";
import { getPlaza, type PlazaEntry } from "@/lib/plaza";
import { cn } from "@/lib/utils";
import { useMessages } from "@/lib/i18n";

type Metric = "totalChange" | "totalPercent" | "monthChange" | "bmi";

const BMI_BAR_MAX = 32;

export default function PlazaPage() {
  const [entries, setEntries] = useState<PlazaEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [metric, setMetric] = useState<Metric>("totalChange");
  const t = useMessages();
  const { total, percent, month, hintLost, hintPercent, hintBmi } = t.plaza;
  const metrics = [
    { key: "totalChange", label: total, unit: "kg", hint: hintLost },
    { key: "totalPercent", label: percent, unit: "%", hint: hintPercent },
    { key: "monthChange", label: month, unit: "kg", hint: hintLost },
    { key: "bmi", label: "BMI", unit: "", hint: hintBmi },
  ] as const;

  const load = useCallback(
    () =>
      getPlaza().then(
        (data) => {
          setEntries(data);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const { unit, hint } = metrics.find((item) => item.key === metric)!;
  // Members without a value for the metric go last
  const sorted = [...(entries ?? [])].sort(
    (a, b) => (a[metric] ?? Infinity) - (b[metric] ?? Infinity),
  );
  const largest =
    metric === "bmi"
      ? BMI_BAR_MAX
      : Math.max(...sorted.map((entry) => Math.abs(entry[metric] ?? 0)), 1);
  const leaders = sorted
    .flatMap(({ nickname, [metric]: value }) =>
      value === null ? [] : [{ nickname, value }],
    )
    .slice(0, 3);

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8">
      <header className="mb-4">
        <h1 className="text-2xl font-extrabold italic">{t.plaza.title}</h1>
        <p className="text-sm text-muted-foreground">
          {entries
            ? `${t.plaza.members(entries.length)} · ${hint}`
            : t.plaza.subtitle}
        </p>
      </header>

      {entries === null ? (
        failed ? (
          <div className="flex flex-col items-center gap-4 py-20">
            <p className="text-muted-foreground">{t.plaza.loadFailed}</p>
            <Button className="h-11 rounded-full px-6" onClick={load}>
              {t.common.retry}
            </Button>
          </div>
        ) : (
          <Spinner className="mx-auto my-20 size-6 text-line" />
        )
      ) : (
        <>
          <LiquidTabs
            label={t.plaza.sortLabel}
            className="mb-6"
            items={metrics.map(({ key, label }) => ({ value: key, label }))}
            value={metric}
            onChange={setMetric}
          />

          {leaders.length > 1 && (
            <Podium leaders={leaders} unit={unit} signed={metric !== "bmi"} />
          )}

          <ol className="mt-4 divide-y">
            {sorted.map((entry, index) => {
              const value = entry[metric];
              const category =
                entry.bmi === null ? null : bmiCategory(entry.bmi);

              return (
                <motion.li
                  layout
                  key={entry.nickname}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: "spring",
                    bounce: 0.3,
                    delay: Math.min(index, 8) * 0.07,
                  }}
                  className={cn(
                    "relative py-4",
                    // A wash of light marks the own row, bleeding off both sides
                    entry.isMe &&
                      "before:absolute before:-inset-x-4 before:inset-y-0 before:-z-10 before:bg-primary/10",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "w-4 shrink-0 text-center text-sm font-semibold text-muted-foreground tabular-nums",
                        value !== null && index < 3 && "text-foreground",
                      )}
                    >
                      {value === null ? "–" : index + 1}
                    </span>
                    <UserAvatar name={entry.nickname} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {entry.nickname}
                        {entry.isMe && (
                          <span className="ml-1.5 font-bold text-line">
                            {t.plaza.me}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.date
                          ? t.plaza.updated(formatDay(entry.date))
                          : t.plaza.noRecords}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "shrink-0 text-2xl font-extrabold italic tabular-nums",
                        metric !== "bmi" && (value ?? 0) < 0 && "text-loss",
                        metric !== "bmi" && (value ?? 0) > 0 && "text-gain",
                      )}
                    >
                      {value === null ? (
                        "—"
                      ) : (
                        <AnimatedNumber
                          key={metric}
                          value={value}
                          signed={metric !== "bmi"}
                        />
                      )}
                      <span className="ml-0.5 text-xs font-normal text-muted-foreground">
                        {value !== null && unit}
                      </span>
                    </p>
                  </div>

                  <div className="ml-7">
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className={cn(
                          "h-full rounded-full",
                          metric === "bmi"
                            ? category?.bar
                            : (value ?? 0) > 0
                              ? "bg-gain"
                              : "bg-loss",
                        )}
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.min(100, (Math.abs(value ?? 0) / largest) * 100)}%`,
                        }}
                        transition={{
                          type: "spring",
                          bounce: 0.2,
                          duration: 1,
                        }}
                      />
                    </div>

                    {entry.weight !== null && (
                      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground tabular-nums">
                        <span>
                          {formatWeight(entry.weight)} kg
                          {category &&
                            ` · BMI ${entry.bmi!.toFixed(1)} ${t.bmi.categories[category.key]}`}
                        </span>
                        <span>
                          {t.plaza.changes(
                            formatChange(entry.monthChange),
                            formatChange(entry.totalChange),
                          )}
                        </span>
                      </p>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </>
      )}
    </main>
  );
}
