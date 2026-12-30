import { useEffect, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { attachLightDismissFallback } from '../lib/dialogUtils';

export function SfwDialog() {
  const { sfwDialogOpen, setSfwDialogOpen, confirmUnlockNsfw } = useApp();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    return attachLightDismissFallback(dlg);
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (sfwDialogOpen && !dlg.open) dlg.showModal();
    if (!sfwDialogOpen && dlg.open) dlg.close();
  }, [sfwDialogOpen]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="sfw-dialog-title"
      onClose={() => setSfwDialogOpen(false)}
      className="w-[min(92vw,420px)]"
    >
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-modal)]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--warn-soft)] text-[var(--warn)]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 id="sfw-dialog-title" className="mt-4 font-display text-[26px] leading-tight text-[var(--text-ink)]">
          确认解锁完整图库？
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-muted)]">
          完整模式包含部分 18+ 成人向人体素体动态（性感系/双人）与内衣泳装参考，仅供成年人进行人体结构研究与合法艺术创作使用。
        </p>
        <form method="dialog" className="mt-5 flex justify-end gap-2">
          <button
            type="submit"
            value="cancel"
            autoFocus
            onClick={() => setSfwDialogOpen(false)}
            className="h-9.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-[13px] font-medium text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            保持安全模式
          </button>
          <button
            type="button"
            onClick={confirmUnlockNsfw}
            className="h-9.5 rounded-xl bg-[var(--warn)] px-4 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            我已成年，确认解锁
          </button>
        </form>
      </div>
    </dialog>
  );
}
