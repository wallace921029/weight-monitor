import { api } from "@/lib/api";
import type { Activity } from "@/lib/energy";

export interface BodyProfile {
  height: number | null;
  activity: Activity | null;
}

export const getProfile = async () =>
  (await api.get<BodyProfile>("/profile")).data;

export const saveProfile = async (changes: {
  height?: number;
  activity?: Activity;
}) => (await api.put<BodyProfile>("/profile", changes)).data;
