import { useState } from "react";
import { LiquidTabs } from "@/components/liquid-tabs";
import { PageHeader } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import {
  getPreference,
  setPreference,
  useMessages,
  type LanguagePreference,
} from "@/lib/i18n";
import { choosePalette, getPalette, PALETTES } from "@/lib/palette";
import { chooseTheme, getTheme, THEMES } from "@/lib/theme";

export default function SettingsPage() {
  const [palette, setPalette] = useState(getPalette);
  const [preference, setChosen] = useState(getPreference);
  const [theme, setTheme] = useState(getTheme);
  const t = useMessages();
  const languages: { value: LanguagePreference; label: string }[] = [
    { value: "system", label: t.settings.system },
    // Each language is named in itself
    { value: "zh", label: "中文" },
    { value: "en", label: "English" },
  ];

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8">
      <PageHeader title={t.settings.title} parent="/account" />
      <div className="mt-6 grid gap-8">
        <Reveal index={0}>
          <section>
            <h2 className="mb-3 text-base font-semibold">
              {t.settings.palette}
            </h2>
            <LiquidTabs
              label={t.settings.palette}
              items={PALETTES.map((value) => ({
                value,
                label: t.settings[value],
              }))}
              value={palette}
              onChange={(next) => {
                choosePalette(next);
                setPalette(next);
              }}
            />
          </section>
        </Reveal>

        <Reveal index={1}>
          <section className="border-t pt-8">
            <h2 className="mb-3 text-base font-semibold">{t.settings.theme}</h2>
            <LiquidTabs
              label={t.settings.theme}
              items={THEMES.map((value) => ({
                value,
                label: t.settings[value],
              }))}
              value={theme}
              onChange={(next) => {
                chooseTheme(next);
                setTheme(next);
              }}
            />
          </section>
        </Reveal>

        <Reveal index={2}>
          <section className="border-t pt-8">
            <h2 className="mb-3 text-base font-semibold">
              {t.settings.language}
            </h2>
            <LiquidTabs
              label={t.settings.language}
              items={languages}
              value={preference}
              onChange={(next) => {
                setPreference(next);
                setChosen(next);
              }}
            />
          </section>
        </Reveal>
      </div>
    </main>
  );
}
