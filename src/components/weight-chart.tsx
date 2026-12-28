import dayjs from "dayjs";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { BMI_AXIS_WIDTH, BmiAxis } from "@/components/bmi-axis";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { LiquidTabs } from "@/components/liquid-tabs";
import { StatRow } from "@/components/stat-row";
import { BMI_CATEGORIES, calcBmi } from "@/lib/bmi";
import { formatWeight } from "@/lib/format";
import type { WeightRecord } from "@/lib/weights";

const ranges = [
  { value: "30", label: "30 天", days: 30 },
  { value: "90", label: "90 天", days: 90 },
  { value: "365", label: "1 年", days: 365 },
  { value: "all", label: "全部", days: null },
];

const config = {
  weight: { label: "体重 (kg)", color: "var(--line)" },
} satisfies ChartConfig;

function axisTicks(values: number[]) {
  const low = Math.min(...values) - 0.2;
  const high = Math.max(...values) + 0.2;
  const step =
    [1, 2, 5, 10, 20, 50].find((size) => (high - low) / size <= 4) ?? 100;
  const start = Math.floor(low / step) * step;
  const count = Math.ceil((high - start) / step) + 1;
  return Array.from({ length: count }, (_, index) => start + index * step);
}

interface Props {
  records: WeightRecord[];
  height: number | null;
}

function PulseDot({ cx, cy }: { cx?: number; cy?: number }) {
  return (
    <g className="pointer-events-none animate-in fade-in fill-mode-both delay-1000 duration-500">
      <circle
        className="origin-center fill-(--color-weight) opacity-50 [transform-box:fill-box] motion-safe:animate-ping"
        cx={cx}
        cy={cy}
        r={9}
      />
      <circle className="fill-(--color-weight)" cx={cx} cy={cy} r={5} />
    </g>
  );
}

export function WeightChart({ records, height }: Props) {
  const [range, setRange] = useState("30");

  const { days, label } = ranges.find((item) => item.value === range)!;
  const period = days ? label : "历史";
  const start = days
    ? dayjs()
        .subtract(days - 1, "day")
        .format("YYYY-MM-DD")
    : "";
  const data = records
    .filter((record) => record.date >= start)
    .map((record) => ({
      time: dayjs(record.date).valueOf(),
      weight: record.weight,
    }));

  const weights = data.map((item) => item.weight);
  // BMI is weight scaled by height, so one curve can be read against two axes
  const toBmi = (weight: number) => calcBmi(weight, height!);
  // Category boundaries close to the data are kept in view to show the distance to them
  const boundaries =
    height && weights.length
      ? BMI_CATEGORIES.slice(1)
          .map((category) => category.from)
          .filter(
            (bmi) =>
              bmi >= toBmi(Math.min(...weights)) - 1.5 &&
              bmi <= toBmi(Math.max(...weights)) + 1.5,
          )
          .map((bmi) => bmi * (height / 100) ** 2)
      : [];
  const ticks = weights.length
    ? axisTicks([...weights, ...boundaries])
    : [];
  const tickFormat =
    data.length > 1 && dayjs(data.at(-1)!.time).diff(data[0].time, "month") >= 6
      ? "YY/M"
      : "M/D";

  return (
    <section>
      <h2 className="sr-only">
        {height ? "体重与 BMI 趋势" : "体重趋势"}
      </h2>

      {data.length === 0 ? (
        <p className="flex h-56 items-center justify-center text-sm text-muted-foreground sm:h-72">
          这个时间范围内没有记录
        </p>
      ) : (
        <>
          <div
            className="mt-3 flex justify-between text-xs text-muted-foreground"
            aria-hidden="true"
          >
            <span>体重 kg</span>
            {height && <span>BMI</span>}
          </div>
          <ChartContainer
            config={config}
            className="mt-1 aspect-auto h-60 w-full touch-pan-y sm:h-72"
          >
            <AreaChart
              // Remounting replays the drawing animation for the new range
              key={range}
              data={data}
              margin={{ top: 8, right: height ? BMI_AXIS_WIDTH : 8, left: 0 }}
            >
              <defs>
                <linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-weight)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-weight)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(time) => dayjs(time).format(tickFormat)}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                padding={{ left: 8, right: 8 }}
              />
              <YAxis
                width={32}
                ticks={ticks}
                domain={[ticks[0], ticks.at(-1)!]}
                tickLine={false}
                axisLine={false}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) =>
                      dayjs(payload[0]?.payload.time).format("YYYY-MM-DD")
                    }
                    formatter={(value) => (
                      <dl className="grid flex-1 grid-cols-[auto_auto] justify-between gap-x-4 gap-y-1 tabular-nums">
                        <dt className="text-muted-foreground">体重</dt>
                        <dd className="text-right font-medium">
                          {formatWeight(Number(value))} kg
                        </dd>
                        {height && (
                          <>
                            <dt className="text-muted-foreground">BMI</dt>
                            <dd className="text-right font-medium">
                              {toBmi(Number(value)).toFixed(1)}
                            </dd>
                          </>
                        )}
                      </dl>
                    )}
                  />
                }
              />
              {boundaries.map((weight) => (
                <ReferenceLine
                  key={weight}
                  y={weight}
                  stroke="var(--muted-foreground)"
                  strokeOpacity={0.5}
                  strokeDasharray="6 4"
                />
              ))}
              <Area
                dataKey="weight"
                type="monotone"
                stroke="var(--color-weight)"
                strokeWidth={3.5}
                fill="url(#weight-fill)"
                dot={data.length <= 14 && { r: 3, fill: "var(--background)" }}
                activeDot={{ r: 6 }}
                isAnimationActive="auto"
                animationDuration={1400}
                animationEasing="ease-in-out"
              />
              <ReferenceDot
                x={data.at(-1)!.time}
                y={data.at(-1)!.weight}
                shape={PulseDot}
              />
              {height && (
                <BmiAxis height={height} domain={[ticks[0], ticks.at(-1)!]} />
              )}
            </AreaChart>
          </ChartContainer>
        </>
      )}

      <LiquidTabs
        label="时间范围"
        className="mx-auto mt-4 max-w-sm"
        items={ranges}
        value={range}
        onChange={setRange}
      />

      {data.length > 0 && (
        <StatRow
          className="mt-6"
          items={[
            {
              label: `${period}最低`,
              value: formatWeight(Math.min(...weights)),
            },
            {
              label: `${period}最高`,
              value: formatWeight(Math.max(...weights)),
            },
          ]}
        />
      )}
    </section>
  );
}
