"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/Toast";
import { usePasswordConfirm } from "@/components/PasswordConfirm";
import { useTranslation } from "@/components/I18nProvider";
import { api, ApiError } from "@/lib/api";

interface AutoBackup {
  name: string;
  bytes: number;
  createdAt: string;
}
interface BackupStatus {
  auto: AutoBackup[];
  extraFolder: string | null;
  lastRestore: { at: string; ok: boolean; message: string | null; safetyBackup: string | null } | null;
}

const RESTART_WAIT_MS = 90_000;

async function failure(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => undefined);
  return new ApiError(body?.error || res.statusText, res.status);
}

async function downloadFile(path: string, password: string, fallbackName: string) {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmPassword: password }),
  });
  if (!res.ok) throw await failure(res);
  const name = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

async function waitForRestart() {
  const deadline = Date.now() + RESTART_WAIT_MS;
  await new Promise((r) => setTimeout(r, 2000));
  while (Date.now() < deadline) {
    try {
      const res = await fetch("/api/auth/status", { cache: "no-store" });
      if (res.ok) return true;
    } catch {
      // still restarting
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

const sizeOf = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export function BackupTab() {
  const { t } = useTranslation();
  const { show } = useToast();
  const { withPasswordConfirm } = usePasswordConfirm();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [restoring, setRestoring] = useState(false);
  const { data, refetch } = useQuery({ queryKey: ["backup-status"], queryFn: () => api.get<BackupStatus>("/backup") });

  async function backupNow() {
    const done = await withPasswordConfirm(t("backup.downloadAction"), async (pw) => {
      await downloadFile("/backup/download", pw, "shop-backup.zip");
      return true;
    });
    if (done) show(t("backup.downloaded"), "success");
  }

  async function downloadAuto(name: string) {
    await withPasswordConfirm(t("backup.downloadAction"), async (pw) => {
      await downloadFile(`/backup/auto/${encodeURIComponent(name)}`, pw, name);
      return true;
    });
  }

  async function restore() {
    if (!file) return;
    if (!window.confirm(t("backup.restoreConfirm", { name: file.name }))) return;
    const staged = await withPasswordConfirm(t("backup.restoreAction"), async (pw) => {
      const res = await fetch("/api/backup/restore", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/octet-stream", "x-confirm-password": pw },
        body: file,
      });
      if (res.status === 401) throw await failure(res);
      if (!res.ok) {
        show((await failure(res)).message, "error");
        return false;
      }
      return true;
    });
    if (!staged) return;
    setRestoring(true);
    const back = await waitForRestart();
    setRestoring(false);
    if (!back) {
      show(t("backup.restartTimeout"), "error");
      return;
    }
    const status = (await refetch()).data;
    if (status?.lastRestore?.ok) {
      show(t("backup.restored"), "success");
      setTimeout(() => window.location.assign("/login"), 1200);
    } else {
      show(status?.lastRestore?.message ?? t("backup.restoreFailed"), "error");
    }
  }

  const last = data?.lastRestore;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-base font-semibold text-foreground">{t("backup.nowTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("backup.nowHelp")}</p>
        <div>
          <Button type="button" onClick={backupNow}>
            <Download className="h-4 w-4" aria-hidden="true" /> {t("backup.downloadAction")}
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-base font-semibold text-foreground">{t("backup.autoTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("backup.autoHelp")}</p>
        {data?.extraFolder && <p className="text-sm text-foreground-muted">{t("backup.extraFolder", { folder: data.extraFolder })}</p>}
        {!data?.auto.length ? (
          <p className="text-sm text-foreground/50">{t("backup.autoNone")}</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {data.auto.map((b) => (
              <li key={b.name} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="text-foreground">{new Date(b.createdAt).toLocaleString()}</span>
                <span className="text-foreground/50">{sizeOf(b.bytes)}</span>
                <Button type="button" variant="secondary" onClick={() => downloadAuto(b.name)}>
                  <Download className="h-4 w-4" aria-hidden="true" /> {t("backup.download")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-base font-semibold text-foreground">{t("backup.restoreTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("backup.restoreHelp")}</p>
        <input ref={fileInput} type="file" accept=".zip,.db" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" aria-label={t("backup.chooseFile")} />
        <div>
          <Button type="button" variant="secondary" disabled={!file || restoring} onClick={restore}>
            {restoring ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
            {restoring ? t("backup.restarting") : t("backup.restoreAction")}
          </Button>
        </div>
        {last && (
          <p className={`text-sm ${last.ok ? "text-foreground-muted" : "text-danger"}`}>
            {last.ok ? t("backup.lastRestoreOk", { when: new Date(last.at).toLocaleString(), safety: last.safetyBackup ?? "-" }) : t("backup.lastRestoreFailed", { when: new Date(last.at).toLocaleString(), message: last.message ?? "" })}
          </p>
        )}
      </Card>
    </div>
  );
}
