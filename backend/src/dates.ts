// Today and the two days before it can be written, everything older is locked
const EDITABLE_DAYS = 3;

// YYYY-MM-DD in the server's time zone
export const today = () => new Date().toLocaleDateString("sv-SE");

export function daysBefore(date: string, days: number) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
}

// Why the record of a date may not be saved or deleted, if it may not
export function lockedReason(date: string) {
  const now = today();
  if (date > now) return "不能记录未来的日期";
  if (date < daysBefore(now, EDITABLE_DAYS - 1)) {
    return `只能记录或修改最近 ${EDITABLE_DAYS} 天的数据`;
  }
}
