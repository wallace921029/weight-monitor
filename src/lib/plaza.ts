import dayjs from "dayjs";
import { api } from "@/lib/api";

export interface PlazaEntry {
  nickname: string;
  isMe: boolean;
  date: string | null;
  weight: number | null;
  bmi: number | null;
  monthChange: number | null;
  totalChange: number | null;
  totalPercent: number | null;
}

export async function getPlaza() {
  const today = dayjs().format("YYYY-MM-DD");
  const { data } = await api.get<PlazaEntry[]>("/plaza", {
    params: { today },
  });
  return data;
}
