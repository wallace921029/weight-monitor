import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { getMessages } from "@/lib/i18n";

export type Gender = "male" | "female";

export interface Profile {
  nickname: string;
  gender: Gender;
  birthday: string;
}

export interface User {
  email: string;
  isAdmin: boolean;
  // Null until the profile has been completed
  nickname: string | null;
  gender: Gender | null;
  birthday: string | null;
  age: number | null;
}

export type Member = User & Profile & { age: number };

export const isMember = (user: User): user is Member => user.birthday !== null;

export interface AuthConfig {
  needsSetup: boolean;
  registrationOpen: boolean;
  inviteRequired: boolean;
}

export interface Credentials {
  email: string;
  password: string;
  inviteCode?: string;
}

export interface RegistrationSettings {
  registrationOpen: boolean;
  inviteRequired: boolean;
  inviteCode: string;
}

export const getCurrentUser = async () =>
  (await api.get<User>("/auth/me")).data;

export const getAuthConfig = async () =>
  (await api.get<AuthConfig>("/auth/config")).data;

export const login = async (credentials: Credentials) =>
  (await api.post<User>("/auth/login", credentials)).data;

export const register = async (credentials: Credentials) =>
  (await api.post<User>("/auth/register", credentials)).data;

export const saveAccount = async (profile: Profile) =>
  (await api.put<User>("/account", profile)).data;

export const logout = async () => {
  await api.post("/auth/logout");
};

export const getSettings = async () =>
  (await api.get<RegistrationSettings>("/admin/settings")).data;

export const updateSettings = async (
  changes: Partial<Omit<RegistrationSettings, "inviteCode">>,
) => (await api.patch<RegistrationSettings>("/admin/settings", changes)).data;

export const regenerateInviteCode = async () =>
  (await api.post<RegistrationSettings>("/admin/invite-code")).data;

export function errorMessage(error: unknown) {
  return (
    (isAxiosError<{ message?: string }>(error) &&
      error.response?.data?.message) ||
    getMessages().common.requestFailed
  );
}
