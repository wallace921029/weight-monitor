import { AnimatedChange, AnimatedNumber } from "@/components/animated-number";
import type { WeightRecord } from "@/lib/weights";
import { formatDay } from "@/lib/format";

export function WeightSummary({ records }: { records: WeightRecord[] }) {
  const latest = records.at(-1);
  const previous = records.at(-2);

  return (
    <section className="flex flex-col items-center pt-6 pb-2 text-center">
      <p className="text-sm text-muted-foreground">
        {latest ? `当前体重 · ${formatDay(latest.date)}` : "当前体重"}
      </p>
      <p className="mt-3 text-[6rem] leading-none font-extrabold italic tracking-tighter tabular-nums">
        {latest ? <AnimatedNumber value={latest.weight} /> : "--"}
        <span className="ml-1.5 text-xl font-normal tracking-normal text-muted-foreground">
          kg
        </span>
      </p>
      {previous && (
        <p className="mt-3 text-sm text-muted-foreground tabular-nums">
          比上次{" "}
          <span className="font-semibold">
            <AnimatedChange value={latest!.weight - previous.weight} />
          </span>{" "}
          kg
        </p>
      )}
      {!latest && (
        <p className="mt-4 text-sm text-muted-foreground">
          记下第一次体重，开始追踪你的变化。
        </p>
      )}
    </section>
  );
}
