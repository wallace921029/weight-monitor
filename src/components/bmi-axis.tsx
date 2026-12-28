import { usePlotArea, useYAxisScale } from "recharts";
import { BMI_CATEGORIES } from "@/lib/bmi";
import { useMessages } from "@/lib/i18n";

const BAR_WIDTH = 8;

interface Props {
  height: number;
  domain: [number, number];
}

// Vertical BMI category bar drawn against the chart's weight axis
export function BmiAxis({ height, domain: [min, max] }: Props) {
  const t = useMessages();
  const plot = usePlotArea();
  const scale = useYAxisScale();
  if (!plot || !scale) return null;

  const x = plot.x + plot.width + 6;
  const labelX = x + BAR_WIDTH + 4;
  const toWeight = (bmi: number) => bmi * (height / 100) ** 2;

  const segments = BMI_CATEGORIES.map((category, index) => {
    // The outer categories are open-ended
    const from = index === 0 ? min : toWeight(category.from);
    const to =
      index === BMI_CATEGORIES.length - 1 ? max : toWeight(category.to);
    return {
      ...category,
      low: Math.max(from, min),
      high: Math.min(to, max),
    };
  }).filter((segment) => segment.high > segment.low);

  return (
    <g className="animate-in fade-in text-[11px] duration-1000">
      {segments.map((segment) => {
        const top = scale(segment.high)!;
        const size = scale(segment.low)! - top;
        return (
          <g key={segment.key}>
            <rect
              className={segment.fill}
              x={x}
              y={top + 1}
              width={BAR_WIDTH}
              height={Math.max(size - 2, 1)}
              rx={BAR_WIDTH / 2}
            />
            {size >= 30 && (
              <text
                className="fill-muted-foreground"
                x={labelX}
                y={top + size / 2}
                dominantBaseline="middle"
              >
                {t.bmi.axis[segment.key]}
              </text>
            )}
          </g>
        );
      })}
      {segments.slice(1).map((segment) => (
        <text
          key={segment.from}
          className="fill-foreground font-medium tabular-nums"
          x={labelX}
          y={scale(segment.low)!}
          dominantBaseline="middle"
        >
          {segment.from}
        </text>
      ))}
    </g>
  );
}
