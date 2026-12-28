import assert from "node:assert/strict";
import { test } from "node:test";
import { energyOf } from "../src/energy.ts";

test("the intake and its direction follow the BMI", () => {
  const intake = (weight: number) =>
    energyOf(weight, 170, 30, "male", "moderate").intake!;

  // BMI 28.7, 23.9, 22.1, 21.1, 19.0 and 17.3
  assert.deepEqual(
    [83, 69, 64, 61, 55, 50].map((weight) => intake(weight).plan),
    ["lose", "trim", "trim", "keep", "build", "gain"],
  );
  assert.deepEqual(energyOf(72, 170, 30, "male", "moderate").intake, {
    plan: "lose",
    min: 1780,
    max: 2030,
    weeklyLoss: { min: 0.5, max: 0.7 },
  });
});

test("a diet has a floor", () => {
  // 70% of a sedentary day is below the 1500 kcal of the guideline
  assert.deepEqual(energyOf(72, 170, 30, "male", "sedentary").intake, {
    plan: "lose",
    min: 1500,
    max: 1570,
    weeklyLoss: { min: 0.4, max: 0.4 },
  });
  // Her basal rate of 1030 is lower than 1200, so it is the floor
  const small = energyOf(55, 150, 60, "female", "sedentary").intake!;
  assert.deepEqual([small.min, small.max], [1030, 1030]);
});
