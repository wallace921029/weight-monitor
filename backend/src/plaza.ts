import { daysBefore } from "./dates.ts";
import type { Store, WeightRecord } from "./db.ts";

const round = (value: number) => Math.round(value * 100) / 100;

export const bmiOf = (weight: number, height: number | null) =>
  height ? Math.round((weight / (height / 100) ** 2) * 10) / 10 : null;

function monthChange(records: WeightRecord[], today: string) {
  const cutoff = daysBefore(today, 30);
  const latest = records.at(-1);
  const baseline = records.findLast((record) => record.date <= cutoff);
  if (!latest || !baseline || latest.date <= cutoff) return null;
  return round(latest.weight - baseline.weight);
}

// Only the figures shown in the plaza leave the server, not the full history
export function plazaEntries(store: Store, userId: number, today: string) {
  return store.listMembers().map((user) => {
    const records = store.list(user.id);
    const latest = records.at(-1);
    const total =
      records.length > 1 ? round(latest!.weight - records[0].weight) : null;

    return {
      nickname: user.nickname,
      isMe: user.id === userId,
      date: latest?.date ?? null,
      weight: latest?.weight ?? null,
      bmi: latest ? bmiOf(latest.weight, user.height) : null,
      monthChange: monthChange(records, today),
      totalChange: total,
      totalPercent:
        total === null ? null : round((total / records[0].weight) * 100),
    };
  });
}
