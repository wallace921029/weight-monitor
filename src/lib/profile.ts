import { api } from "@/lib/api";

export async function getHeight() {
  const { data } = await api.get<{ height: number | null }>("/profile");
  return data.height;
}

export async function saveHeight(height: number) {
  const { data } = await api.put<{ height: number }>("/profile", { height });
  return data.height;
}
