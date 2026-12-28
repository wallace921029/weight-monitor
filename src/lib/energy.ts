import type { Gender } from "@/lib/auth";
import { calcBmi } from "@/lib/bmi";

export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

export type Activity = keyof typeof ACTIVITY_FACTORS;

export const ACTIVITIES = Object.keys(ACTIVITY_FACTORS) as Activity[];

// The formula only holds for adults
export const ADULT_AGE = 18;

const toTens = (value: number) => Math.round(value / 10) * 10;

// Shares of the daily total to eat, chosen by BMI: lose weight when overweight,
// gain when underweight, otherwise drift towards the middle of the healthy range
function planFor(bmi: number) {
  if (bmi >= 24) return { plan: "lose" as const, low: 0.7, high: 0.8 };
  if (bmi > 21.7) return { plan: "trim" as const, low: 0.8, high: 0.9 };
  if (bmi >= 20.7) return { plan: "keep" as const, low: 0.95, high: 1.05 };
  if (bmi >= 18.5) return { plan: "build" as const, low: 1, high: 1.1 };
  return { plan: "gain" as const, low: 1.1, high: 1.2 };
}

export type IntakePlan = ReturnType<typeof planFor>["plan"];

// The lowest a diet goes when overweight, after the national guideline on adult
// obesity, or the basal rate where that is lower. The other plans never go below
// the basal rate.
const DIET_FLOOR = { male: 1500, female: 1200 };

const KCAL_PER_KG = 7700;

function intakeFor(bmi: number, bmr: number, total: number, gender: Gender) {
  const { plan, low, high } = planFor(bmi);
  const floor = plan === "lose" ? Math.min(DIET_FLOOR[gender], bmr) : bmr;
  const min = toTens(Math.max(total * low, floor));
  const max = toTens(Math.max(total * high, floor));
  // In kg, what eating this much each day would take off in theory
  const perWeek = (intake: number) =>
    Math.round((((total - intake) * 7) / KCAL_PER_KG) * 10) / 10;
  const weeklyLoss =
    plan === "lose" || plan === "trim"
      ? { min: perWeek(max), max: perWeek(min) }
      : null;
  return { plan, min, max, weeklyLoss };
}

// Basal metabolic rate by Mifflin-St Jeor, the daily total and the advised
// intake, in kcal, rounded as they are estimates
export function energyOf(
  weight: number,
  height: number,
  age: number,
  gender: Gender,
  activity: Activity | null,
) {
  const bmr =
    10 * weight + 6.25 * height - 5 * age + (gender === "male" ? 5 : -161);
  const total = activity ? bmr * ACTIVITY_FACTORS[activity] : null;
  return {
    bmr: toTens(bmr),
    dailyEnergy: total && toTens(total),
    intake: total && intakeFor(calcBmi(weight, height), bmr, total, gender),
  };
}
