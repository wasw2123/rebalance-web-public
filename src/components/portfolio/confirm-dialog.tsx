"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/** 재사용 삭제/위험 작업 확인 다이얼로그. */
export function ConfirmDialog({
  triggerLabel,
  triggerVariant = "outline",
  triggerSize = "sm",
  triggerDisabled = false,
  title,
  description,
  confirmLabel = "삭제",
  confirmVariant = "destructive",
  showTextInput = false,
  textInputPlaceholder,
  onConfirm,
  onConfirmWithText,
}: {
  triggerLabel: React.ReactNode;
  triggerVariant?: "default" | "outline" | "ghost" | "destructive";
  triggerSize?: "default" | "sm" | "xs";
  /** true면 트리거 버튼을 비활성화한다. 스크린리더 포커스 보존을 위해 숨기지 않음. */
  triggerDisabled?: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  confirmVariant?: "default" | "destructive" | "outline";
  showTextInput?: boolean;
  textInputPlaceholder?: string;
  onConfirm?: () => void | Promise<void>;
  onConfirmWithText?: (text: string) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [text, setText] = useState("");

  const handle = async () => {
    setPending(true);
    try {
      if (showTextInput && onConfirmWithText) {
        await onConfirmWithText(text);
      } else if (onConfirm) {
        await onConfirm();
      }
      setOpen(false);
      setText("");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={triggerVariant} size={triggerSize} disabled={triggerDisabled} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {showTextInput && (
          <div className="py-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={textInputPlaceholder}
              autoFocus
            />
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>취소</DialogClose>
          <Button variant={confirmVariant} disabled={pending} onClick={handle}>
            {pending ? "처리 중…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
