import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { useSyncExternalStore } from "react";
import { en } from "./en";
import { zh, type Messages } from "./zh";

export type { BmiGoalKey, BmiKey, Messages } from "./zh";

export type Language = "zh" | "en";
export type LanguagePreference = "system" | Language;

const dictionaries: Record<Language, Messages> = { zh, en };
const listeners = new Set<() => void>();
let language: Language = "zh";

export function getPreference(): LanguagePreference {
  const saved = localStorage.getItem("language");
  return saved === "zh" || saved === "en" ? saved : "system";
}

export const getLanguage = () => language;
export const getMessages = () => dictionaries[language];

function apply() {
  const preference = getPreference();
  language =
    preference !== "system"
      ? preference
      : navigator.language.toLowerCase().startsWith("zh")
        ? "zh"
        : "en";
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.title = getMessages().appName;
  // The name under the home screen icon
  document
    .querySelector('link[rel="manifest"]')
    ?.setAttribute(
      "href",
      language === "zh" ? "/manifest.webmanifest" : "/manifest.en.webmanifest",
    );
  dayjs.locale(language === "zh" ? "zh-cn" : "en");
  listeners.forEach((notify) => notify());
}

export function setPreference(preference: LanguagePreference) {
  if (preference === "system") localStorage.removeItem("language");
  else localStorage.setItem("language", preference);
  apply();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Components that show text call this to follow the language
export const useMessages = () => useSyncExternalStore(subscribe, getMessages);

window.addEventListener("languagechange", apply);
apply();
