import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, EyeOff, Loader2, RefreshCw } from "lucide-react";
import { deleteServiceToken, getServiceTokenStatus, setServiceToken } from "@/services/admin/school";
import type { School, ServiceTokenStatus } from "@/types/school";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** 与后端 IsValidServiceToken 一致：32-256 个可见 ASCII 字符，不含空格。 */
const TOKEN_PATTERN = /^[!-~]{32,256}$/;

const ERROR_MESSAGES: Record<string, string> = {
  "token is used by another school": "该凭据已被其他学校使用，每个学校必须使用不同的凭据",
  "school not found": "学校不存在，请刷新页面",
  "route not found": "当前 Luminous 版本不支持服务凭据，请先升级后端",
};

function errorText(err: unknown, fallback: string) {
  if (!(err instanceof Error)) return fallback;
  return ERROR_MESSAGES[err.message] ?? err.message;
}

function generateToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

interface ServiceTokenDialogProps {
  school: School;
  onClose: () => void;
}

/** 打开时挂载、关闭时卸载，输入的凭据不会留在页面状态中。 */
export function ServiceTokenDialog({ school, onClose }: ServiceTokenDialogProps) {
  // undefined 表示尚未查到状态，null 表示未设置
  const [status, setStatus] = useState<ServiceTokenStatus | null>();
  const [loadError, setLoadError] = useState("");
  const [token, setToken] = useState("");
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getServiceTokenStatus(school.code).then(
      (result) => {
        if (active) setStatus(result);
      },
      (err) => {
        if (active) setLoadError(errorText(err, "查询失败"));
      },
    );
    return () => {
      active = false;
    };
  }, [school.code]);

  const value = token.trim();
  const valid = TOKEN_PATTERN.test(value);
  const busy = saving || deleting;

  const handleGenerate = () => {
    setToken(generateToken());
    setVisible(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("已复制");
    } catch {
      setVisible(true);
      toast.error("复制失败，请手动选择并复制");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setServiceToken(school.code, value);
      toast.success("服务凭据已保存，立即生效");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "保存失败"));
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteServiceToken(school.code);
      toast.success("服务凭据已删除");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "删除失败"));
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  let statusText = "正在查询…";
  if (loadError) statusText = loadError;
  else if (status === null) statusText = "未设置，该校的 MCP 个人密钥不可用";
  else if (status) statusText = `已设置，更新于 ${new Date(status.updated_at).toLocaleString("zh-CN")}`;

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !busy) onClose();
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>服务凭据 · {school.name}</DialogTitle>
            <DialogDescription>
              Luminous 用它访问该校的 EduApi，必须与 EduApi 的 LUMINOUS_INTERNAL_TOKEN 相同。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p className={`text-sm ${loadError ? "text-destructive" : ""}`} role="status">
              当前状态：{statusText}
            </p>
            {!school.website.startsWith("https://") && (
              <p className="text-sm text-destructive">
                该校的官方网站地址不是 https，设置凭据后 MCP 个人密钥仍不可用。
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="service-token">{status ? "新凭据" : "凭据"}</Label>
              <div className="flex items-center gap-1">
                <Input
                  id="service-token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder="粘贴已有凭据，或点击随机生成"
                  className="rounded-xl font-mono"
                  aria-invalid={value !== "" && !valid}
                  aria-describedby="service-token-hint"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-lg"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? "隐藏凭据" : "显示凭据"}
                >
                  {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-lg"
                  onClick={handleCopy}
                  disabled={!valid}
                  aria-label="复制凭据"
                >
                  <Copy className="size-3.5" />
                </Button>
              </div>
              <p
                id="service-token-hint"
                className={`text-xs ${value !== "" && !valid ? "text-destructive" : "text-muted-foreground"}`}
              >
                32 到 256 个字符，只能用英文字母、数字和符号，不含空格。每个学校必须不同。
              </p>
            </div>
            <Button variant="outline" className="rounded-xl gap-2" onClick={handleGenerate} disabled={busy}>
              <RefreshCw className="size-3.5" />
              随机生成
            </Button>
            <p className="text-xs text-muted-foreground">
              保存后无法再查看原文，请先复制并填入 EduApi，然后重启 EduApi。两边不一致时，该校的 MCP
              个人密钥暂时不可用。
            </p>
          </div>
          <DialogFooter>
            {status && (
              <Button
                variant="ghost"
                className="rounded-xl text-destructive hover:text-destructive sm:mr-auto"
                onClick={() => setConfirmingDelete(true)}
                disabled={busy}
              >
                删除凭据
              </Button>
            )}
            <Button variant="outline" onClick={onClose} disabled={busy} className="rounded-xl">
              取消
            </Button>
            <Button onClick={handleSave} disabled={busy || !valid} className="rounded-xl">
              {saving ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="删除服务凭据"
        description={`删除后，「${school.name}」的 MCP 个人密钥会立即不可用，重新设置凭据后恢复。`}
        confirmLabel="删除"
        variant="destructive"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
