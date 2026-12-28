import { PlusIcon, ScaleIcon, UserIcon, UsersIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from "react-router";
import { LiquidGlass } from "@/components/liquid-glass";
import { LiquidTabs } from "@/components/liquid-tabs";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import {
  getCurrentUser,
  isMember,
  logout,
  type Member,
  type User,
} from "@/lib/auth";
import AuthPage from "@/pages/auth";
import OnboardingPage from "@/pages/onboarding";
import { useMessages } from "@/lib/i18n";

export interface Session {
  user: Member;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

const links = [
  { value: "/", name: "log", icon: ScaleIcon },
  { value: "/plaza", name: "plaza", icon: UsersIcon },
  { value: "/account", name: "account", icon: UserIcon },
] as const;

export default function AppLayout() {
  // undefined while the session is being checked, null when signed out
  const [user, setUser] = useState<User | null>();
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const t = useMessages();
  const tabs = links.map(({ value, name, icon: Icon }) => ({
    value,
    label: (
      <>
        <Icon className="size-5 sm:size-4" />
        {t.nav[name]}
      </>
    ),
  }));

  const load = useCallback(
    () =>
      getCurrentUser().then(setUser, (error) => {
        if (error.response?.status === 401) setUser(null);
        else setFailed(true);
      }),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    // Return to the login screen when the session expires
    const id = api.interceptors.response.use(undefined, (error) => {
      if (
        error.response?.status === 401 &&
        !error.config.url.startsWith("/auth/")
      ) {
        setUser(null);
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  async function signOut() {
    try {
      await logout();
      navigate("/");
      setUser(null);
    } catch {
      toast.add({ type: "error", title: t.nav.signOutFailed });
    }
  }

  // The pages with records open the entry drawer when they see this parameter
  function record() {
    const here = pathname === "/" || pathname === "/history";
    navigate(`${here ? pathname : "/"}?record`, {
      replace: here,
      preventScrollReset: here,
    });
  }

  // Pages without a tab of their own highlight the one they belong to
  const parents: Record<string, string> = {
    "/history": "/",
    "/settings": "/account",
  };
  const tab = parents[pathname] ?? pathname;

  if (user === undefined) {
    return failed ? (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-muted-foreground">
          {t.nav.offline}
        </p>
        <Button
          className="h-11 rounded-full px-6"
          onClick={() => {
            setFailed(false);
            load();
          }}
        >
          {t.common.retry}
        </Button>
      </div>
    ) : (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-6 text-line" />
      </div>
    );
  }

  if (user === null) {
    return <AuthPage onSignIn={setUser} />;
  }

  if (!isMember(user)) {
    return (
      <OnboardingPage user={user} onSaved={setUser} onSignOut={signOut} />
    );
  }

  return (
    <>
      <nav className="sticky top-3 z-40 mx-auto hidden w-96 pt-3 sm:block">
        <LiquidTabs
          navigation
          label={t.nav.label}
          items={tabs}
          value={tab}
          onChange={(path) => navigate(path)}
        />
      </nav>

      <Outlet context={{ user, setUser, signOut } satisfies Session} />
      <ScrollRestoration />

      <div className="fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 sm:hidden">
        <nav className="flex-1">
          <LiquidTabs
            navigation
            label={t.nav.label}
            items={tabs}
            value={tab}
            onChange={(path) => navigate(path)}
            className="p-1.5"
            itemClassName="h-13 flex-col gap-0.5 text-xs"
          />
        </nav>
        <LiquidGlass className="liquid-accent size-16 shrink-0 rounded-full">
          <button
            type="button"
            aria-label={t.nav.record}
            className="flex size-full items-center justify-center rounded-full outline-none transition-transform focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-85"
            onClick={record}
          >
            <PlusIcon className="size-7" />
          </button>
        </LiquidGlass>
      </div>
    </>
  );
}
