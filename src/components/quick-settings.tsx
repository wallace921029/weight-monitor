import { LanguagesIcon, MoonIcon, SunIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getLanguage, setPreference, useMessages } from "@/lib/i18n";
import { chooseTheme, isDark } from "@/lib/theme";

// For the screens before the app, whose settings page has the full choices
export function QuickSettings() {
  const t = useMessages();
  const [dark, setDark] = useState(isDark);
  const buttonClass = "h-9 rounded-full text-muted-foreground";

  return (
    <div className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 flex gap-1">
      <Button
        variant="ghost"
        className={`${buttonClass} w-9`}
        aria-label={t.common.toggleTheme}
        onClick={() => {
          chooseTheme(dark ? "light" : "dark");
          setDark(!dark);
        }}
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </Button>
      <Button
        variant="ghost"
        className={buttonClass}
        onClick={() => setPreference(getLanguage() === "zh" ? "en" : "zh")}
      >
        <LanguagesIcon />
        {t.common.switchLanguage}
      </Button>
    </div>
  );
}
