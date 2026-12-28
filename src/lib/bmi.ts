import type { BmiGoalKey } from "@/lib/i18n";

// Chinese adult BMI classification (WS/T 428-2013), the same for both sexes
export const BMI_CATEGORIES = [
  {
    key: "low" as const,
    from: 15,
    to: 18.5,
    bar: "bg-bmi-low",
    fill: "fill-bmi-low",
    stroke: "stroke-bmi-low",
    badge: "bg-bmi-low/12 text-bmi-low",
  },
  {
    key: "normal" as const,
    from: 18.5,
    to: 24,
    bar: "bg-bmi-normal",
    fill: "fill-bmi-normal",
    stroke: "stroke-bmi-normal",
    badge: "bg-bmi-normal/12 text-bmi-normal",
  },
  {
    key: "over" as const,
    from: 24,
    to: 28,
    bar: "bg-bmi-over",
    fill: "fill-bmi-over",
    stroke: "stroke-bmi-over",
    badge: "bg-bmi-over/12 text-bmi-over",
  },
  {
    key: "obese" as const,
    from: 28,
    to: 32,
    bar: "bg-bmi-obese",
    fill: "fill-bmi-obese",
    stroke: "stroke-bmi-obese",
    badge: "bg-bmi-obese/12 text-bmi-obese",
  },
];

const squareMeters = (height: number) => (height / 100) ** 2;

export function calcBmi(weight: number, height: number) {
  return Math.round((weight / squareMeters(height)) * 10) / 10;
}

export function bmiCategory(bmi: number) {
  return (
    BMI_CATEGORIES.find((category) => bmi < category.to) ??
    BMI_CATEGORIES.at(-1)!
  );
}

export function healthyWeightRange(height: number) {
  return [18.5 * squareMeters(height), 23.9 * squareMeters(height)];
}

// Midpoint of the healthy range 18.5–23.9
export const HEALTHY_MIDDLE = 21.2;

export function healthyMiddleWeight(height: number) {
  return HEALTHY_MIDDLE * squareMeters(height);
}

// The next step towards the middle of the healthy range
export function nextBmiGoal(weight: number, height: number) {
  const bmi = calcBmi(weight, height);
  const [goalBmi, goal]: [number, BmiGoalKey] =
    bmi >= 28
      ? [27.9, "over"]
      : bmi >= 24
        ? [23.9, "normal"]
        : bmi < 18.5
          ? [18.5, "normal"]
          : [HEALTHY_MIDDLE, "middle"];
  const target = Math.round(goalBmi * squareMeters(height) * 10) / 10;
  const change = Math.round((target - weight) * 10) / 10;
  return { bmi: goalBmi, goal, target, change };
}
