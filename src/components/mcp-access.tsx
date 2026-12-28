import { CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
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
import { toast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/auth";
import {
  createMcpToken,
  deleteMcpToken,
  getMcpStatus,
  mcpConfig,
} from "@/lib/mcp";
import { useMessages } from "@/lib/i18n";

export function McpAccess() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const t = useMessages();

  useEffect(() => {
    getMcpStatus().then(
      (status) => setEnabled(status.enabled),
      (error) => toast.add({ type: "error", title: errorMessage(error) }),
    );
  }, []);

  async function run(change: () => Promise<void>) {
    setBusy(true);
    try {
      await change();
    } catch (error) {
      toast.add({ type: "error", title: errorMessage(error) });
    }
    setBusy(false);
  }

  const generate = () =>
    run(async () => {
      setToken(await createMcpToken());
      setEnabled(true);
    });

  const disable = () =>
    run(async () => {
      await deleteMcpToken();
      setToken(null);
      setEnabled(false);
    });

  async function copy() {
    try {
      // Only available on localhost or HTTPS
      await navigator.clipboard.writeText(mcpConfig(token!));
      toast.add({ type: "success", title: t.mcp.configCopied });
    } catch {
      toast.add({ type: "error", title: t.common.copyFailed });
    }
  }

  if (enabled === null) return null;

  return (
    <section className="border-t pt-8">
      <h2 className="text-base font-semibold">{t.mcp.title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {t.mcp.intro}
      </p>

      {token && (
        <>
          <pre className="mt-3 rounded-2xl bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap select-all">
            {mcpConfig(token)}
          </pre>
          <p className="mt-2 text-xs text-muted-foreground">
            {t.mcp.once}
          </p>
        </>
      )}

      <div className="mt-4 flex justify-center gap-2">
        {token && (
          <Button className="h-10 rounded-full px-5" onClick={copy}>
            <CopyIcon />
            {t.mcp.copyConfig}
          </Button>
        )}
        {enabled ? (
          <>
            <Confirm
              label={t.mcp.regenerate}
              title={t.mcp.regenerateTitle}
              description={t.mcp.regenerateHint}
              disabled={busy}
              onConfirm={generate}
            />
            <Confirm
              label={t.mcp.disable}
              title={t.mcp.disableTitle}
              description={t.mcp.disableHint}
              disabled={busy}
              onConfirm={disable}
            />
          </>
        ) : (
          <Button
            className="h-10 rounded-full px-5"
            disabled={busy}
            onClick={generate}
          >
            {t.mcp.create}
          </Button>
        )}
      </div>
    </section>
  );
}

function Confirm({
  label,
  title,
  description,
  disabled,
  onConfirm,
}: {
  label: string;
  title: string;
  description: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const t = useMessages();

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            className="h-10 rounded-full px-5"
            disabled={disabled}
          />
        }
      >
        {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">
            {t.common.cancel}
          </AlertDialogCancel>
          <AlertDialogCancel
            variant="default"
            className="h-11"
            onClick={onConfirm}
          >
            {t.common.confirm}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
