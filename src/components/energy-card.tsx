import { AnimatedNumber } from "@/components/animated-number";
import { LiquidTabs } from "@/components/liquid-tabs";
import { StatRow } from "@/components/stat-row";
import type { Gender } from "@/lib/auth";
import {
  ACTIVITIES,
  ADULT_AGE,
  energyOf,
  type Activity,
} from "@/lib/energy";
import { useMessages } from "@/lib/i18n";

interface Props {
  weight: number;
  height: number;
  age: number;
  gender: Gender;
  activity: Activity | null;
  onActivityChange: (activity: Activity) => void;
}

// "0.5–0.7", or a single figure when both ends round to the same
function formatLoss(loss: { min: number; max: number } | null) {
  if (!loss) return "";
  const [min, max] = [loss.min.toFixed(1), loss.max.toFixed(1)];
  return min === max ? min : `${min}–${max}`;
}

export function EnergyCard({
  weight,
  height,
  age,
  gender,
  activity,
  onActivityChange,
}: Props) {
  const t = useMessages();
  const { bmr, dailyEnergy, intake } = energyOf(
    weight,
    height,
    age,
    gender,
    activity,
  );

  return (
    <section className="border-t pt-8">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{t.energy.title}</h2>
        <span className="text-xs text-muted-foreground">kcal</span>
      </div>

      {age < ADULT_AGE ? (
        <p className="mt-2 text-muted-foreground">{t.energy.adultsOnly}</p>
      ) : (
        <>
          <StatRow
            className="mt-4"
            items={[
              {
                label: t.energy.bmr,
                value: <AnimatedNumber value={bmr} digits={0} />,
              },
              {
                label: t.energy.daily,
                value:
                  dailyEnergy === null ? (
                    "—"
                  ) : (
                    <AnimatedNumber value={dailyEnergy} digits={0} />
                  ),
              },
            ]}
          />
          <LiquidTabs
            className="mt-5"
            itemClassName="px-1"
            label={t.energy.activity}
            items={ACTIVITIES.map((value) => ({
              value,
              label: t.energy.levels[value],
            }))}
            value={activity}
            onChange={onActivityChange}
          />
          <p className="mt-3 text-center text-sm text-muted-foreground">
            {activity ? t.energy.hints[activity] : t.energy.choose}
          </p>

          {intake && (
            <div className="mt-6 text-center">
              <h3 className="text-sm text-muted-foreground">
                {t.energy.intake} · {t.energy.plans[intake.plan]}
              </h3>
              <p className="mt-1 text-3xl font-extrabold text-line italic tabular-nums">
                <AnimatedNumber value={intake.min} digits={0} />
                {intake.max > intake.min && (
                  <>
                    {" – "}
                    <AnimatedNumber value={intake.max} digits={0} />
                  </>
                )}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t.energy.advice(intake.plan, formatLoss(intake.weeklyLoss))}
              </p>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t.energy.note}
          </p>
        </>
      )}
    </section>
  );
}
