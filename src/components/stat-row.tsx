import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatRow({
  items,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid auto-cols-fr grid-flow-col divide-x divide-border text-center tabular-nums",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label}>
          <dd className="text-2xl font-extrabold italic">{item.value}</dd>
          <dt className="mt-0.5 text-xs text-muted-foreground">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}
