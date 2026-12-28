import dayjs from "dayjs";
import { PlusIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { AnimatedChange } from "@/components/animated-number";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { BmiCard } from "@/components/bmi-card";
import { Reveal } from "@/components/reveal";
import { StatRow } from "@/components/stat-row";
import { WeightChart } from "@/components/weight-chart";
import { WeightEntry } from "@/components/weight-entry";
import { WeightHistory } from "@/components/weight-history";
import { WeightSummary } from "@/components/weight-summary";
import { errorMessage } from "@/lib/auth";
import { healthyMiddleWeight } from "@/lib/bmi";
import { celebrate } from "@/lib/celebrate";
import { changeSince, formatWeight } from "@/lib/format";
import { getHeight, saveHeight } from "@/lib/profile";
import {
  deleteWeight,
  listWeights,
  saveWeight,
  type WeightRecord,
} from "@/lib/weights";
import { useMessages } from "@/lib/i18n";

export default function HomePage() {
  const today = dayjs().format("YYYY-MM-DD");
  const [records, setRecords] = useState<WeightRecord[] | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [entry, setEntry] = useState({ open: false, date: today, session: 0 });
  const [params, setParams] = useSearchParams();
  const t = useMessages();

  const load = useCallback(
    () =>
      Promise.all([listWeights(), getHeight()]).then(
        ([weights, height]) => {
          setRecords(weights);
          setHeight(height);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  function openEntry(date: string) {
    setEntry(({ session }) => ({ open: true, date, session: session + 1 }));
  }

  // Set by the record button of the tab bar
  useEffect(() => {
    if (!records || !params.has("record")) return;
    // A frame later, so that the page is on screen before the drawer slides up
    const frame = requestAnimationFrame(() => {
      setEntry(({ session }) => ({
        open: true,
        date: today,
        session: session + 1,
      }));
      setParams({}, { replace: true, preventScrollReset: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [records, params, setParams, today]);

  function closeEntry() {
    setEntry((current) => ({ ...current, open: false }));
  }

  async function handleSave(record: WeightRecord) {
    try {
      const saved = await saveWeight(record);
      setRecords((current) =>
        [...(current ?? []).filter((r) => r.date !== saved.date), saved].sort(
          (a, b) => a.date.localeCompare(b.date),
        ),
      );
      closeEntry();

      const previous = records?.findLast((r) => r.date < saved.date);
      const isLatest = !records?.some((r) => r.date > saved.date);
      const diff = previous ? saved.weight - previous.weight : 0;
      // Without a height there is no target, so losing weight counts as progress
      const goal = height ? healthyMiddleWeight(height) : 0;
      const closer =
        previous &&
        Math.abs(saved.weight - goal) < Math.abs(previous.weight - goal);
      if (isLatest && closer) {
        celebrate();
        toast.add({
          type: "success",
          title: t.home.closer(diff < 0, formatWeight(Math.abs(diff))),
        });
      } else {
        toast.add({ type: "success", title: t.common.saved });
      }
    } catch (error) {
      toast.add({ type: "error", title: errorMessage(error) });
    }
  }

  async function handleSaveHeight(value: number) {
    try {
      setHeight(await saveHeight(value));
      toast.add({ type: "success", title: t.common.saved });
      return true;
    } catch {
      toast.add({ type: "error", title: t.common.requestFailed });
      return false;
    }
  }

  async function handleDelete(date: string) {
    try {
      await deleteWeight(date);
      setRecords((current) => (current ?? []).filter((r) => r.date !== date));
      closeEntry();
      toast.add({ type: "success", title: t.home.deleted });
    } catch (error) {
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
              <Reveal index={4}>
                <WeightHistory records={records} onSelect={openEntry} />
              </Reveal>
            </div>
          )}

          <WeightEntry
            open={entry.open}
            session={entry.session}
            initialDate={entry.date}
            records={records}
            onClose={closeEntry}
            onSave={handleSave}
            onDelete={handleDelete}
          />
        </>
      )}
    </main>
  );
}
