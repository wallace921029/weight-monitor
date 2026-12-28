import dayjs from "dayjs";
import { useEffect, useState } from "react";

const currentDay = () => dayjs().format("YYYY-MM-DD");

// A home screen app stays in memory for days, and agents record through MCP in
// the meantime, so coming back to the app reads the data again
export function useRefreshOnReturn(load: () => void) {
  // Unchanged data renders nothing, the new day has to do that by itself
  const [, setDay] = useState(currentDay);

  useEffect(() => {
    const handle = () => {
      if (document.visibilityState !== "visible") return;
      setDay(currentDay());
      load();
    };
    document.addEventListener("visibilitychange", handle);
    return () => document.removeEventListener("visibilitychange", handle);
  }, [load]);
}

// Keeps the state as it is when nothing changed, so that charts and lists do
// not replay their animations
export const unlessSame =
  <T>(next: T) =>
  (current: T) =>
    JSON.stringify(current) === JSON.stringify(next) ? current : next;
