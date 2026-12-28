import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  value: number;
  signed?: boolean;
  // The decimals always shown
  digits?: number;
}

export function AnimatedNumber({ value, signed, digits = 1 }: Props) {
  // Start from zero so the digits also roll on first render
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <NumberFlow
      value={Math.round(shown * 100) / 100}
      format={{
        minimumFractionDigits: digits,
        maximumFractionDigits: 2,
        signDisplay: signed ? "exceptZero" : "auto",
      }}
    />
  );
}

export function AnimatedChange({ value }: { value: number | null }) {
  if (value === null) return "—";
  const rounded = Math.round(value * 100) / 100;

  return (
    <span className={cn(rounded < 0 && "text-loss", rounded > 0 && "text-gain")}>
      <AnimatedNumber value={value} signed />
    </span>
  );
}
