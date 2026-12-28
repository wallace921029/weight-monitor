import dayjs from "dayjs";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidTabs } from "@/components/liquid-tabs";
import {
  errorMessage,
  saveAccount,
  type Gender,
  type User,
} from "@/lib/auth";
import { useMessages } from "@/lib/i18n";

const inputClass = "h-12 rounded-2xl px-4 text-base";

interface Props {
  user: User;
  submitLabel: string;
  onSaved: (user: User) => void;
}

export function ProfileForm({ user, submitLabel, onSaved }: Props) {
  const [nickname, setNickname] = useState(user.nickname ?? "");
  const [gender, setGender] = useState(user.gender);
  const [birthday, setBirthday] = useState(user.birthday ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useMessages();
  const genders: { value: Gender; label: string }[] = [
    { value: "male", label: t.profile.male },
    { value: "female", label: t.profile.female },
  ];

  // Ages 5–120, as accepted by the server
  const earliest = dayjs().subtract(121, "year").add(1, "day");
  const latest = dayjs().subtract(5, "year");
  const min = earliest.format("YYYY-MM-DD");
  const max = latest.format("YYYY-MM-DD");
  const age =
    birthday >= min && birthday <= max
      ? dayjs().diff(birthday, "year")
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gender) {
      setError(t.profile.chooseGender);
      return;
    }
    setBusy(true);
    setError("");
    try {
      onSaved(
        await saveAccount({
          nickname: nickname.trim(),
          gender,
          birthday,
        }),
      );
    } catch (cause) {
      setError(errorMessage(cause));
    }
    setBusy(false);
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
      <Input
        className={inputClass}
        aria-label={t.profile.nickname}
        placeholder={t.profile.nicknameHint}
        autoComplete="off"
        required
        maxLength={20}
        pattern=".*\S.*"
        value={nickname}
        onChange={(event) => setNickname(event.target.value)}
      />
      <LiquidTabs
        label={t.profile.gender}
        items={genders}
        value={gender}
        onChange={setGender}
        itemClassName="h-10 text-base"
      />
      {/* A visible label, as empty date inputs show no placeholder on iOS */}
      <label className="flex h-12 items-center gap-3 rounded-2xl bg-muted pr-1.5 pl-4">
        <span className="font-medium">{t.profile.birthday}</span>
        <span className="flex-1 text-sm text-muted-foreground tabular-nums">
          {age !== null && t.profile.age(age)}
        </span>
        <Input
          type="date"
          required
          min={min}
          max={max}
          value={birthday}
          onChange={(event) => setBirthday(event.target.value)}
          className="h-9 w-40 rounded-xl border-0 bg-card text-base"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        type="submit"
        className="h-12 rounded-full text-base active:scale-95"
        disabled={busy}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
