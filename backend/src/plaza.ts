import { daysBefore } from "./dates.ts";
import type { Store } from "./db.ts";

const round = (value: number) => Math.round(value * 100) / 100;

export const bmiOf = (weight: number, height: number | null) =>
  height ? Math.round((weight / (height / 100) ** 2) * 10) / 10 : null;

// Only the figures shown in the plaza leave the server, not the full history
export function plazaEntries(store: Store, userId: number, today: string) {
  const cutoff = daysBefore(today, 30);

  return store.listMembers().map((user) => {
    const { first, latest, baseline } = store.comparedRecords(user.id, cutoff);
    const total =
      latest && latest.date !== first!.date
        ? round(latest.weight - first!.weight)
        : null;
    // Nothing recent to compare if the latest record is as old as the cutoff
    const month =
      latest && baseline && latest.date > cutoff
        ? round(latest.weight - baseline.weight)
        : null;

    return {
      nickname: user.nickname,
      isMe: user.id === userId,
      date: latest?.date ?? null,
      weight: latest?.weight ?? null,
      bmi: latest ? bmiOf(latest.weight, user.height) : null,
      monthChange: month,
      totalChange: total,
      totalPercent:
        total === null ? null : round((total / first!.weight) * 100),
    };
  });
}
