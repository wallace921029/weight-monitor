import dayjs from "dayjs";
import { getMessages } from "@/lib/i18n";
import type { WeightRecord } from "@/lib/weights";

const round = (value: number) => Math.round(value * 100) / 100;

export function formatWeight(weight: number) {
  return weight.toFixed(Math.round(weight * 100) % 10 ? 2 : 1);
}

export function formatChange(change: number | null) {
  if (change === null) return "—";
  const value = round(change);
  return `${value > 0 ? "+" : ""}${formatWeight(value)}`;
}

export function formatDay(date: string) {
  const t = getMessages();
  if (date === dayjs().format("YYYY-MM-DD")) return t.common.today;
  if (date === dayjs().subtract(1, "day").format("YYYY-MM-DD")) {
    return t.common.yesterday;
  }
  const day = dayjs(date);
  return day.format(
    day.isSame(dayjs(), "year") ? t.date.day : t.date.dayWithYear,
  );
}

export function changeSince(
  records: WeightRecord[],
  days: number,
  valueOf = (record: WeightRecord) => record.weight,
) {
  const cutoff = dayjs().subtract(days, "day").format("YYYY-MM-DD");
  const latest = records.at(-1);
  const baseline = records.findLast((record) => record.date <= cutoff);
  if (!latest || !baseline || latest.date <= cutoff) return null;
  return valueOf(latest) - valueOf(baseline);
}
