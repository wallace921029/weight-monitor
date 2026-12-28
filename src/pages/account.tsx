import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { CopyIcon, LogOutIcon, PencilIcon, RefreshCwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import type { Session } from "@/components/app-layout";
import { LiquidTabs } from "@/components/liquid-tabs";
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
import { choosePalette, getPalette, PALETTES } from "@/lib/palette";

export default function AccountPage() {
  const { user, setUser, signOut } = useOutletContext<Session>();
  const [editing, setEditing] = useState(false);
  const [palette, setPalette] = useState(getPalette);
  const popup = useRef<HTMLDivElement>(null);

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8">
      <h1 className="text-2xl font-extrabold italic">我的</h1>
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
              {user.gender === "male" ? "男" : "女"} · {user.age} 岁 ·{" "}
              {user.isAdmin ? "管理员" : "成员"}
            </p>
            <Button
              variant="link"
              className="mt-1 h-9"
              onClick={() => setEditing(true)}
            >
              <PencilIcon />
              编辑资料
            </Button>
          </section>
        </Reveal>

        <Reveal index={1}>
          <section className="border-t pt-8">
            <h2 className="mb-3 text-base font-semibold">配色</h2>
            <LiquidTabs
              label="配色"
              items={PALETTES}
              value={palette}
              onChange={(next) => {
                choosePalette(next);
                setPalette(next);
              }}
            />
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
            退出登录
          </Button>
        </Reveal>
      </div>

      <Drawer open={editing} onOpenChange={setEditing} showSwipeHandle>
        <DrawerPrimitive.VirtualKeyboardProvider>
          <DrawerContent
            ref={popup}
            className="data-[swipe-direction=down]:rounded-t-3xl sm:mx-auto sm:max-w-md"
            initialFocus={() => popup.current}
          >
            <DrawerHeader className="text-center md:text-center">
              <DrawerTitle>编辑资料</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--drawer-keyboard-inset,0px)))]">
              <ProfileForm
                user={user}
                submitLabel="保存"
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

const inviteLink = (code: string) => `${location.origin}/?invite=${code}`;

function RegistrationCard() {
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [busy, setBusy] = useState(false);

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
      toast.add({ type: "success", title: "邀请链接已复制" });
    } catch {
      toast.add({ type: "error", title: "复制失败，请手动复制" });
    }
  }

  if (!settings) return null;

  const { registrationOpen, inviteRequired, inviteCode } = settings;

  return (
    <section className="border-t pt-8">
      <h2 className="text-base font-semibold">注册设置</h2>

      <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
        <span>
          开放注册
          <span className="block text-xs text-muted-foreground">
            关闭后任何人都无法注册新账号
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
          需要邀请码
          <span className="block text-xs text-muted-foreground">
            关闭后无需邀请码即可注册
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
          <p className="text-xs text-muted-foreground">邀请码（可重复使用）</p>
          <p className="my-2 font-mono text-4xl font-semibold tracking-[0.2em] select-all">
            {inviteCode}
          </p>
          <p className="mb-3 text-xs break-all text-muted-foreground select-all">
            {inviteLink(inviteCode)}
          </p>
          <div className="flex justify-center gap-2">
            <Button className="h-10 rounded-full px-5" onClick={copy}>
              <CopyIcon />
              复制邀请链接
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
                重新生成
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>重新生成邀请码</AlertDialogTitle>
                  <AlertDialogDescription>
                    旧邀请码会立即失效，已注册的账号不受影响。
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="h-11">取消</AlertDialogCancel>
                  <AlertDialogCancel
                    variant="default"
                    className="h-11"
                    onClick={() => apply(regenerateInviteCode)}
                  >
                    生成
                  </AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}

      {registrationOpen && !inviteRequired && (
        <p className="mt-3 rounded-2xl bg-bmi-over/12 p-3 text-sm">
          当前任何能访问本站的人都可以注册，并看到广场里的数据。
        </p>
      )}
    </section>
  );
}
