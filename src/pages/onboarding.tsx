import { motion } from "motion/react";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/auth";
import { useMessages } from "@/lib/i18n";
import { QuickSettings } from "@/components/quick-settings";

interface Props {
  user: User;
  onSaved: (user: User) => void;
  onSignOut: () => void;
}

export default function OnboardingPage({ user, onSaved, onSignOut }: Props) {
  const t = useMessages();

  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-4 px-4 py-8">
      <QuickSettings />
      <motion.section
        className="text-center [&_form]:text-left"
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.profile.title}
        </h1>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          {t.profile.subtitle}
        </p>
        <ProfileForm user={user} submitLabel={t.profile.start} onSaved={onSaved} />
      </motion.section>
      <Button
        variant="link"
        className="h-9 text-muted-foreground"
        onClick={onSignOut}
      >
        {t.common.signOut}
      </Button>
    </main>
  );
}
