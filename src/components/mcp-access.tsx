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

export function McpAccess() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      toast.add({ type: "success", title: "配置已复制" });
    } catch {
      toast.add({ type: "error", title: "复制失败，请手动复制" });
    }
  }

  if (enabled === null) return null;

  return (
    <section className="border-t pt-8">
      <h2 className="text-base font-semibold">AI 助手接入（MCP）</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        让 Agent 帮你记录体重、查看广场。拿到配置的人可以读写你的体重记录，请勿分享。
      </p>

      {token && (
        <>
          <pre className="mt-3 rounded-2xl bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap select-all">
            {mcpConfig(token)}
          </pre>
          <p className="mt-2 text-xs text-muted-foreground">
            令牌只显示这一次，离开页面后无法再查看。
          </p>
        </>
      )}

      <div className="mt-4 flex justify-center gap-2">
        {token && (
          <Button className="h-10 rounded-full px-5" onClick={copy}>
            <CopyIcon />
            复制配置
          </Button>
        )}
        {enabled ? (
          <>
            <Confirm
              label="重新生成"
              description="旧令牌会立即失效，需要把新配置填到 Agent 里。"
              disabled={busy}
              onConfirm={generate}
            />
            <Confirm
              label="停用"
              description="令牌会立即失效，Agent 将无法再访问。"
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
            生成访问令牌
          </Button>
        )}
      </div>
    </section>
  );
}

function Confirm({
  label,
  description,
  disabled,
  onConfirm,
}: {
  label: string;
  description: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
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
          <AlertDialogTitle>{label}访问令牌</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">取消</AlertDialogCancel>
          <AlertDialogCancel
            variant="default"
            className="h-11"
            onClick={onConfirm}
          >
            确定
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
