import { AnimatedChange, AnimatedNumber } from "@/components/animated-number";
import type { WeightRecord } from "@/lib/weights";
import { formatDay } from "@/lib/format";
import { useMessages } from "@/lib/i18n";

export function WeightSummary({ records }: { records: WeightRecord[] }) {
  const t = useMessages();
  const latest = records.at(-1);
  const previous = records.at(-2);

  return (
    <section className="flex flex-col items-center pt-6 pb-2 text-center">
      <p className="text-sm text-muted-foreground">
        {latest
          ? `${t.summary.current} · ${formatDay(latest.date)}`
          : t.summary.current}
      </p>
      <p className="mt-3 text-[6rem] leading-none font-extrabold italic tracking-tighter tabular-nums">
        {latest ? <AnimatedNumber value={latest.weight} /> : "--"}
        <span className="ml-1.5 text-xl font-normal tracking-normal text-muted-foreground">
          kg
        </span>
      </p>
      {previous && (
        <p className="mt-3 text-sm text-muted-foreground tabular-nums">
          {t.summary.sinceLast}{" "}
          <span className="font-semibold">
            <AnimatedChange value={latest!.weight - previous.weight} />
          </span>{" "}
          kg
        </p>
      )}
      {!latest && (
        <p className="mt-4 text-sm text-muted-foreground">
          {t.summary.empty}
        </p>
      )}
    </section>
  );
}
