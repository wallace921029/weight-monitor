import dayjs from "dayjs";
import { PlusIcon } from "lucide-react";
import { useOutletContext } from "react-router";
import { AnimatedChange } from "@/components/animated-number";
import type { Session } from "@/components/app-layout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { BmiCard } from "@/components/bmi-card";
import { EnergyCard } from "@/components/energy-card";
import { Reveal } from "@/components/reveal";
import { StatRow } from "@/components/stat-row";
import { WeightChart } from "@/components/weight-chart";
import { WeightEntry } from "@/components/weight-entry";
import { WeightHistory } from "@/components/weight-history";
import { WeightSummary } from "@/components/weight-summary";
import { useWeightRecords } from "@/hooks/use-weight-records";
import { errorMessage } from "@/lib/auth";
import type { Activity } from "@/lib/energy";
import { changeSince } from "@/lib/format";
import { saveProfile } from "@/lib/profile";
import { useMessages } from "@/lib/i18n";

export default function HomePage() {
  const {
    today,
    records,
    profile: { height, activity },
    setProfile,
    failed,
    load,
    openEntry,
    entry,
  } = useWeightRecords();
  const { user } = useOutletContext<Session>();
  const t = useMessages();

  async function handleSaveHeight(value: number) {
    try {
      setProfile(await saveProfile({ height: value }));
      toast.add({ type: "success", title: t.common.saved });
      return true;
    } catch {
      toast.add({ type: "error", title: t.common.requestFailed });
      return false;
    }
  }

  async function handleActivity(next: Activity) {
    const previous = activity;
    setProfile({ height, activity: next });
    try {
      await saveProfile({ activity: next });
    } catch (error) {
      setProfile({ height, activity: previous });
      toast.add({ type: "error", title: errorMessage(error) });
    }
  }

  const recordedToday = records?.some((record) => record.date === today);
  const addLabel = recordedToday ? t.home.editToday : t.home.addToday;
  // Change over the last days, or since the first record
  const change = (days?: number) => (
    <AnimatedChange
      value={
        days
          ? changeSince(records!, days)
          : records!.length > 1
            ? records!.at(-1)!.weight - records![0].weight
            : null
      }
    />
  );
  const bmiCard = (
    <BmiCard
      height={height}
      records={records ?? []}
      onSave={handleSaveHeight}
    />
  );

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8 lg:max-w-5xl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="size-12 rounded-2xl shadow-md" />
          <div>
            <h1 className="text-2xl font-extrabold italic">{t.appName}</h1>
            <p className="text-sm text-muted-foreground">
              {dayjs().format(t.date.header)}
            </p>
          </div>
        </div>
        {records && (
          <Button
            className="hidden h-10 rounded-full px-5 sm:inline-flex"
            onClick={() => openEntry(today)}
          >
            <PlusIcon />
            {addLabel}
          </Button>
        )}
      </header>

      {records === null ? (
        failed ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <p className="text-muted-foreground">
              {t.home.offline}
            </p>
            <Button className="h-11 rounded-full px-6" onClick={load}>
              {t.common.retry}
            </Button>
          </div>
        ) : (
          <Spinner className="mx-auto my-20 size-6 text-line" />
        )
      ) : (
        <>
          {records.length === 0 ? (
            <div className="mx-auto grid max-w-lg gap-10">
              <Reveal index={0}>
                <WeightSummary records={records} />
              </Reveal>
              <Reveal index={1}>{bmiCard}</Reveal>
            </div>
          ) : (
            <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="grid gap-12">
                <div className="grid gap-4">
                  <Reveal index={0}>
                    <WeightSummary records={records} />
                  </Reveal>
                  <Reveal index={1}>
                    <WeightChart records={records} height={height} />
                  </Reveal>
                  <Reveal index={2}>
                    <StatRow
                      className="border-t pt-4"
                      items={[
                        { label: t.stats.days7, value: change(7) },
                        { label: t.stats.days30, value: change(30) },
                        { label: t.stats.total, value: change() },
                      ]}
                    />
                  </Reveal>
                </div>
                <Reveal index={3}>{bmiCard}</Reveal>
              </div>
              {/* The first of this column has no divider beside the other one */}
              <div className="grid gap-12 lg:[&>:first-child>section]:border-0 lg:[&>:first-child>section]:pt-0">
                {height && (
                  <Reveal index={4}>
                    <EnergyCard
                      weight={records.at(-1)!.weight}
                      height={height}
                      age={user.age}
                      gender={user.gender}
                      activity={activity}
                      onActivityChange={handleActivity}
                    />
                  </Reveal>
                )}
                <Reveal index={5}>
                  <WeightHistory
                    preview
                    records={records}
                    onSelect={openEntry}
                  />
                </Reveal>
              </div>
            </div>
          )}

          <WeightEntry records={records} {...entry} />
        </>
      )}
    </main>
  );
}
