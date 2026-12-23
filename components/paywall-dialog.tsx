"use client";

import { Check, Coffee } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface PaywallDialogProps {
  open: boolean;
  onClose: () => void
}

const PERKS = ["无限次 AI 识图", "按场景的选购与搭配建议", "记录导出与周报"];

export function PaywallDialog({ open, onClose }: PaywallDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-[20px] font-semibold tracking-tight text-ink">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-primary">
              <Coffee size={18} strokeWidth={1.8} />
            </span>
            今天的免费次数用完了
          </DialogTitle>
          <DialogDescription className="pt-1 text-[13px] leading-relaxed text-ink-soft">
            每天可以免费识别 3 次。访客演示模式下不限次数。
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-[22px] bg-canvas p-4">
          <div className="flex items-baseline gap-1.5">
            <span className="tabular text-[30px] font-semibold tracking-tight text-ink">¥6.66</span>
            <span className="text-[12px] text-ink-soft">/ 月</span>
          </div>
          <ul className="mt-3 space-y-2">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-center gap-2 text-[13px] text-ink">
                <Check size={14} className="text-primary" />
                {perk}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[18px] border border-line bg-paper px-4 py-3 text-[12px] leading-relaxed text-ink-soft">
          开通方式：添加微信 <span className="font-mono font-semibold text-ink">nutrisnap</span>，备注「开通会员」获取激活码。
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-12 w-full items-center justify-center rounded-[18px] bg-ink text-[14px] font-medium text-[#f3f1ea] transition-colors hover:bg-primary"
        >
          我知道了
        </button>
      </DialogContent>
    </Dialog>
  );
}
