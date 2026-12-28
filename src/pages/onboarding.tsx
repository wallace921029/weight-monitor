import { motion } from "motion/react";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/auth";

interface Props {
  user: User;
  onSaved: (user: User) => void;
  onSignOut: () => void;
}

export default function OnboardingPage({ user, onSaved, onSignOut }: Props) {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-4 px-4 py-8">
      <motion.section
        className="text-center [&_form]:text-left"
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-semibold tracking-tight">完善资料</h1>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          填写后即可开始记录体重
        </p>
        <ProfileForm user={user} submitLabel="开始使用" onSaved={onSaved} />
      </motion.section>
      <Button
        variant="link"
        className="h-9 text-muted-foreground"
        onClick={onSignOut}
      >
        退出登录
      </Button>
    </main>
  );
}
