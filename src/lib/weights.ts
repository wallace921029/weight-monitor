import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { api } from "@/lib/api";

export interface WeightRecord {
  date: string;
  weight: number;
}

// The server locks everything but today and the two days before
export const earliestEditable = () =>
  dayjs().subtract(2, "day").format("YYYY-MM-DD");

export const isEditable = (date: string) =>
  date >= earliestEditable() && date <= dayjs().format("YYYY-MM-DD");

export async function listWeights() {
  const { data } = await api.get<WeightRecord[]>("/weights");
  if (!Array.isArray(data)) {
    throw new Error("Unexpected response");
  }
  return data;
}

export async function saveWeight({ date, weight }: WeightRecord) {
  const { data } = await api.put<WeightRecord>(`/weights/${date}`, { weight });
  return data;
}

export async function deleteWeight(date: string) {
  try {
    await api.delete(`/weights/${date}`);
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 404) {
      throw error;
    }
  }
}
