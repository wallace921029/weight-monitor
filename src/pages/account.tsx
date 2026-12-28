import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import {
  ChevronRightIcon,
  CopyIcon,
  LogOutIcon,
  PencilIcon,
  RefreshCwIcon,
  SettingsIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import type { Session } from "@/components/app-layout";
import { McpAccess } from "@/components/mcp-access";
import { ProfileForm } from "@/components/profile-form";
import { Reveal } from "@/components/reveal";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/user-avatar";
import {
  errorMessage,
  getSettings,
  regenerateInviteCode,
  updateSettings,
  type RegistrationSettings,
} from "@/lib/auth";
import { useMessages } from "@/lib/i18n";

export default function AccountPage() {
  const { user, setUser, signOut } = useOutletContext<Session>();
  const [editing, setEditing] = useState(false);
  const t = useMessages();
  const popup = useRef<HTMLDivElement>(null);

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8">
      <h1 className="text-2xl font-extrabold italic">{t.account.title}</h1>
      <div className="mt-6 grid gap-8">
        <Reveal index={0}>
          <section className="flex flex-col items-center text-center">
            <UserAvatar
              name={user.nickname}
              className="size-24 text-4xl"
            />
            <p className="mt-3 max-w-full truncate text-2xl font-semibold">
              {user.nickname}
            </p>
            <p className="max-w-full truncate text-sm text-muted-foreground">
              {user.email}
            </p>
            <p className="text-sm text-muted-foreground">
              {user.gender === "male" ? t.profile.male : t.profile.female} ·{" "}
              {t.profile.age(user.age)} ·{" "}
              {user.isAdmin ? t.account.admin : t.account.member}
            </p>
            <Button
              variant="link"
              className="mt-1 h-9"
              onClick={() => setEditing(true)}
            >
              <PencilIcon />
              {t.account.editProfile}
            </Button>
          </section>
        </Reveal>

        <Reveal index={1}>
          <section className="border-t pt-8">
            <Link
              to="/settings"
              className="flex min-h-12 items-center gap-3 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <SettingsIcon className="size-5 text-line" />
              <span className="flex-1">
                <span className="block text-base font-semibold">
                  {t.settings.title}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t.settings.hint}
                </span>
              </span>
              <ChevronRightIcon className="size-4 text-muted-foreground" />
            </Link>
          </section>
        </Reveal>

        <Reveal index={1}>
          <McpAccess />
        </Reveal>

        {user.isAdmin && (
          <Reveal index={1}>
            <RegistrationCard />
          </Reveal>
        )}

        <Reveal index={2}>
          <Button
            variant="ghost"
            className="h-12 w-full rounded-full text-base text-destructive"
            onClick={signOut}
          >
            <LogOutIcon />
            {t.common.signOut}
          </Button>
        </Reveal>
      </div>

      <footer className="mt-6 flex justify-center">
        <a
          href="https://github.com/wallace921029/weight-monitor"
          target="_blank"
          rel="noreferrer"
          aria-label={t.account.repository}
          className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <GitHubIcon />
        </a>
      </footer>

      <Drawer open={editing} onOpenChange={setEditing} showSwipeHandle>
        <DrawerPrimitive.VirtualKeyboardProvider>
          <DrawerContent
            ref={popup}
            className="data-[swipe-direction=down]:rounded-t-3xl sm:mx-auto sm:max-w-md"
            initialFocus={() => popup.current}
          >
            <DrawerHeader className="text-center md:text-center">
              <DrawerTitle>{t.account.editProfile}</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--drawer-keyboard-inset,0px)))]">
              <ProfileForm
                user={user}
                submitLabel={t.common.save}
                onSaved={(saved) => {
                  setUser(saved);
                  setEditing(false);
                }}
              />
            </div>
          </DrawerContent>
        </DrawerPrimitive.VirtualKeyboardProvider>
      </Drawer>
    </main>
  );
}

// lucide has no brand icons
function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 19 19"
      fill="currentColor"
      className="size-6"
      aria-hidden="true"
    >
      <path d="M9.356 1.85C5.05 1.85 1.57 5.356 1.57 9.694a7.84 7.84 0 0 0 5.324 7.44c.387.079.528-.168.528-.376 0-.182-.013-.805-.013-1.454-2.165.467-2.616-.935-2.616-.935-.349-.91-.864-1.143-.864-1.143-.71-.48.051-.48.051-.48.787.051 1.2.805 1.2.805.695 1.194 1.817.857 2.268.649.064-.507.27-.857.49-1.052-1.728-.182-3.545-.857-3.545-3.87 0-.857.31-1.558.8-2.104-.078-.195-.349-1 .077-2.078 0 0 .657-.208 2.14.805a7.5 7.5 0 0 1 1.946-.26c.657 0 1.328.092 1.946.26 1.483-1.013 2.14-.805 2.14-.805.426 1.078.155 1.883.078 2.078.502.546.799 1.247.799 2.104 0 3.013-1.818 3.675-3.558 3.87.284.247.528.714.528 1.454 0 1.052-.012 1.896-.012 2.156 0 .208.142.455.528.377a7.84 7.84 0 0 0 5.324-7.441c.013-4.338-3.48-7.844-7.773-7.844" />
    </svg>
  );
}

const inviteLink = (code: string) => `${location.origin}/?invite=${code}`;

function RegistrationCard() {
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const t = useMessages();

  useEffect(() => {
    getSettings().then(setSettings, (error) =>
      toast.add({ type: "error", title: errorMessage(error) }),
    );
  }, []);

  async function apply(change: () => Promise<RegistrationSettings>) {
    setBusy(true);
    try {
      setSettings(await change());
    } catch (error) {
      toast.add({ type: "error", title: errorMessage(error) });
    }
    setBusy(false);
  }

  async function copy() {
    try {
      // Only available on localhost or HTTPS
      await navigator.clipboard.writeText(inviteLink(settings!.inviteCode));
      toast.add({ type: "success", title: t.registration.linkCopied });
    } catch {
      toast.add({ type: "error", title: t.common.copyFailed });
    }
  }

  if (!settings) return null;

  const { registrationOpen, inviteRequired, inviteCode } = settings;

  return (
    <section className="border-t pt-8">
      <h2 className="text-base font-semibold">{t.registration.title}</h2>

      <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
        <span>
          {t.registration.open}
          <span className="block text-xs text-muted-foreground">
            {t.registration.openHint}
          </span>
        </span>
        <Switch
          checked={registrationOpen}
          disabled={busy}
          onCheckedChange={(checked) =>
            apply(() => updateSettings({ registrationOpen: checked }))
          }
        />
      </label>
      <label className="mt-2 flex min-h-12 items-center justify-between gap-3">
        <span>
          {t.registration.inviteRequired}
          <span className="block text-xs text-muted-foreground">
            {t.registration.inviteHint}
          </span>
        </span>
        <Switch
          checked={inviteRequired}
          disabled={busy || !registrationOpen}
          onCheckedChange={(checked) =>
            apply(() => updateSettings({ inviteRequired: checked }))
          }
        />
      </label>

      {registrationOpen && inviteRequired && (
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            {t.registration.code}
          </p>
          <p className="my-2 font-mono text-4xl font-semibold tracking-[0.2em] select-all">
            {inviteCode}
          </p>
          <p className="mb-3 text-xs break-all text-muted-foreground select-all">
            {inviteLink(inviteCode)}
          </p>
          <div className="flex justify-center gap-2">
            <Button className="h-10 rounded-full px-5" onClick={copy}>
              <CopyIcon />
              {t.registration.copyLink}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="outline"
                    className="h-10 rounded-full px-5"
                    disabled={busy}
                  />
                }
              >
                <RefreshCwIcon />
                {t.registration.regenerate}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t.registration.regenerateTitle}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t.registration.regenerateHint}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="h-11">
                    {t.common.cancel}
                  </AlertDialogCancel>
                  <AlertDialogCancel
                    variant="default"
                    className="h-11"
                    onClick={() => apply(regenerateInviteCode)}
                  >
                    {t.registration.generate}
                  </AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}

      {registrationOpen && !inviteRequired && (
        <p className="mt-3 rounded-2xl bg-bmi-over/12 p-3 text-sm">
          {t.registration.publicWarning}
        </p>
      )}
    </section>
  );
}
