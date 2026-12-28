import { motion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  errorMessage,
  getAuthConfig,
  login,
  register,
  type AuthConfig,
  type User,
} from "@/lib/auth";
import { useMessages } from "@/lib/i18n";
import { QuickSettings } from "@/components/quick-settings";

export default function AuthPage({
  onSignIn,
}: {
  onSignIn: (user: User) => void;
}) {
  const [config, setConfig] = useState<AuthConfig | null>(null);
  // An invite link opens the register form with its code filled in
  const [params, setParams] = useSearchParams();
  const invite = params.get("invite") ?? "";
  const [wantsRegister, setWantsRegister] = useState(invite !== "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [inviteCode, setInviteCode] = useState(invite);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useMessages();

  useEffect(() => {
    getAuthConfig().then(setConfig, (cause) => setError(errorMessage(cause)));
  }, []);

  const registering = Boolean(
    config?.needsSetup || (wantsRegister && config?.registrationOpen),
  );
  const title = config?.needsSetup
    ? t.auth.createAdmin
    : registering
      ? t.auth.signUp
      : t.auth.welcome;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (registering && password !== confirm) {
      setError(t.auth.passwordMismatch);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const user = registering
        ? await register({ email, password, inviteCode })
        : await login({ email, password });
      if (invite) setParams({}, { replace: true });
      onSignIn(user);
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  const inputClass = "h-13 rounded-full px-5 text-base";

  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 px-4 py-8">
      <QuickSettings />
      <motion.div
        className="flex flex-col items-center gap-3"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span className="relative flex size-28 items-center justify-center">
          {[0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              aria-hidden="true"
              className="absolute inset-4 rounded-full border border-foreground/20"
              animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: ring * 0.8 }}
            />
          ))}
          <motion.img
            src="/logo.png"
            alt=""
            className="relative size-24 rounded-3xl shadow-xl"
            initial={{ rotate: -180, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.9 }}
          />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.appName}
        </h1>
      </motion.div>

      <motion.section
        className="text-center [&_form]:text-left"
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        {config?.needsSetup && (
          <p className="mt-1 text-sm text-muted-foreground">
            {t.auth.adminHint}
          </p>
        )}

        <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
          <Input
            className={inputClass}
            type="email"
            aria-label={t.auth.email}
            placeholder={t.auth.email}
            autoComplete="email"
            autoCapitalize="none"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Input
            className={inputClass}
            type="password"
            aria-label={t.auth.password}
            placeholder={registering ? t.auth.newPassword : t.auth.password}
            autoComplete={registering ? "new-password" : "current-password"}
            required
            minLength={registering ? 8 : undefined}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {registering && (
            <Input
              className={inputClass}
              type="password"
              aria-label={t.auth.confirmPassword}
              placeholder={t.auth.confirmPassword}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          )}
          {registering && config?.inviteRequired && (
            <Input
              className={`${inputClass} uppercase placeholder:normal-case`}
              aria-label={t.auth.inviteCode}
              placeholder={t.auth.inviteCode}
              autoComplete="off"
              autoCapitalize="characters"
              required
              maxLength={32}
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
            />
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="h-12 rounded-full text-base active:scale-95"
            disabled={busy || !config}
          >
            {registering ? t.auth.register : t.auth.signIn}
          </Button>
        </form>

        {config && !config.needsSetup && (
          <div className="mt-3 text-center text-sm text-muted-foreground">
            {config.registrationOpen ? (
              <Button
                variant="link"
                className="h-9"
                onClick={() => {
                  setWantsRegister(!wantsRegister);
                  setError("");
                }}
              >
                {registering ? t.auth.toSignIn : t.auth.toRegister}
              </Button>
            ) : (
              t.auth.closed
            )}
          </div>
        )}
      </motion.section>
    </main>
  );
}
