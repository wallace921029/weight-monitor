import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "@/components/ui/toast";
import {
  unlessSame,
  useRefreshOnReturn,
} from "@/hooks/use-refresh-on-return";
import { errorMessage } from "@/lib/auth";
import { healthyMiddleWeight } from "@/lib/bmi";
import { celebrate } from "@/lib/celebrate";
import { formatWeight } from "@/lib/format";
import { useMessages } from "@/lib/i18n";
import { getProfile, type BodyProfile } from "@/lib/profile";
import {
  deleteWeight,
  listWeights,
  saveWeight,
  type WeightRecord,
} from "@/lib/weights";

// The records of the signed-in member and the drawer that edits them
export function useWeightRecords() {
  const today = dayjs().format("YYYY-MM-DD");
  const [records, setRecords] = useState<WeightRecord[] | null>(null);
  const [profile, setProfile] = useState<BodyProfile>({
    height: null,
    activity: null,
  });
  const [failed, setFailed] = useState(false);
  const [entry, setEntry] = useState({ open: false, date: today, session: 0 });
  const [params, setParams] = useSearchParams();
  const t = useMessages();

  const load = useCallback(
    () =>
      Promise.all([listWeights(), getProfile()]).then(
        ([weights, profile]) => {
          setRecords(unlessSame<WeightRecord[] | null>(weights));
          setProfile(unlessSame(profile));
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  useRefreshOnReturn(load);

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
      const goal = profile.height ? healthyMiddleWeight(profile.height) : 0;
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

  return {
    today,
    records,
    profile,
    setProfile,
    failed,
    load,
    openEntry,
    // Spread onto WeightEntry once the records are there
    entry: {
      open: entry.open,
      session: entry.session,
      initialDate: entry.date,
      onClose: closeEntry,
      onSave: handleSave,
      onDelete: handleDelete,
    },
  };
}
