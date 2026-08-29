"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Pencil, Trash2, Plus, Save, X, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/portfolio/confirm-dialog";
import {
  useAssetNotes,
  useCreateHoldingNote,
  useUpdateHoldingNote,
  useDeleteHoldingNote,
} from "@/hooks/notes";
import type {
  HoldingNoteResponse,
  HoldingNoteOutcome,
  UpdateHoldingNoteRequest,
} from "@/types/api";

export const OUTCOME_LABELS: Record<HoldingNoteOutcome, string> = {
  rise: "상승",
  sideways: "횡보",
  fall: "하락",
};

export const OUTCOME_CLASS: Record<HoldingNoteOutcome, string> = {
  rise: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  sideways: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  fall: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

/** "68000.00000000" → "68,000" */
export function formatNotePrice(raw: string | null): string {
  if (!raw) return "";
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n.toLocaleString() : raw;
}

/** 콤마 제거해서 숫자 문자열로 변환 (API 전송용) */
function stripCommas(s: string): string {
  return s.replace(/,/g, "");
}

/** 입력값을 콤마 포맷으로 변환 ("70000" → "70,000") */
function formatWithCommas(s: string): string {
  const raw = s.replace(/[^0-9]/g, "");
  if (!raw) return "";
  return Number(raw).toLocaleString();
}

export function OutcomePicker({
  value,
  onChange,
}: {
  value: HoldingNoteOutcome | null;
  onChange: (v: HoldingNoteOutcome | null) => void;
}) {
  if (value) {
    return (
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${OUTCOME_CLASS[value]}`}
      >
        {OUTCOME_LABELS[value]}
      </button>
    );
  }

  return (
    <div className="flex gap-1">
      {(["rise", "sideways", "fall"] as HoldingNoteOutcome[]).map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className="rounded px-2 py-0.5 text-xs font-medium bg-muted text-text-secondary transition-colors hover:bg-muted/80"
        >
          {OUTCOME_LABELS[o]}
        </button>
      ))}
    </div>
  );
}

export function NoteForm({
  onSubmit,
  isPending,
}: {
  onSubmit: (data: {
    content: string;
    outcome: HoldingNoteOutcome | null;
    entryPrice: string | null;
    targetPrice: string | null;
  }) => Promise<void>;
  isPending: boolean;
}) {
  const [content, setContent] = useState("");
  const [outcome, setOutcome] = useState<HoldingNoteOutcome | null>(null);
  const [entryPrice, setEntryPrice] = useState("");
  const [targetPrice, setTargetPrice] = useState("");

  const handleSubmit = async () => {
    if (!content.trim()) return;
    await onSubmit({
      content: content.trim(),
      outcome,
      entryPrice: entryPrice.trim() ? stripCommas(entryPrice.trim()) : null,
      targetPrice: targetPrice.trim() ? stripCommas(targetPrice.trim()) : null,
    });
    setContent("");
    setOutcome(null);
    setEntryPrice("");
    setTargetPrice("");
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="노트 내용을 입력하세요 (최대 1000자)"
        maxLength={1000}
        rows={3}
        className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <OutcomePicker value={outcome} onChange={setOutcome} />
        <Input
          type="text"
          inputMode="numeric"
          placeholder="매수가"
          value={entryPrice}
          onChange={(e) => setEntryPrice(formatWithCommas(e.target.value))}
          className="h-7 w-24 px-2 text-xs"
          aria-label="매수 시 주가"
        />
        <Input
          type="text"
          inputMode="numeric"
          placeholder="목표가"
          value={targetPrice}
          onChange={(e) => setTargetPrice(formatWithCommas(e.target.value))}
          className="h-7 w-24 px-2 text-xs"
          aria-label="목표가"
        />
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={!content.trim() || isPending}
          className="ml-auto"
        >
          <Plus className="mr-1 h-4 w-4" />
          추가
        </Button>
      </div>
    </div>
  );
}

export function NoteItem({
  note,
  onUpdate,
  onDelete,
  isUpdating,
}: {
  note: HoldingNoteResponse;
  onUpdate: (noteId: number, body: UpdateHoldingNoteRequest) => Promise<void>;
  onDelete: (noteId: number) => Promise<void>;
  isUpdating: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(note.content);
  const [outcome, setOutcome] = useState<HoldingNoteOutcome | null>(
    note.outcome,
  );
  const [entryPrice, setEntryPrice] = useState(formatNotePrice(note.entryPrice));
  const [targetPrice, setTargetPrice] = useState(formatNotePrice(note.targetPrice));

  const [pendingOutcome, setPendingOutcome] = useState<HoldingNoteOutcome | null>(null);
  const graceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const pendingOutcomeRef = useRef(pendingOutcome);
  useEffect(() => {
    pendingOutcomeRef.current = pendingOutcome;
  }, [pendingOutcome]);

  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  const clearGraceTimer = useCallback(() => {
    if (graceTimerRef.current) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      // 컴포넌트 언마운트 시점에 대기 중인 상태가 있다면 즉시 적용
      if (graceTimerRef.current && pendingOutcomeRef.current) {
        clearTimeout(graceTimerRef.current);
        onUpdateRef.current(note.id, { outcome: pendingOutcomeRef.current }).catch(() => {});
      } else {
        clearGraceTimer();
      }
    };
  }, [clearGraceTimer, note.id]);

  const handleSave = async () => {
    clearGraceTimer();
    await onUpdate(note.id, {
      content: content.trim() || note.content,
      outcome: pendingOutcome ?? outcome,
      entryPrice: entryPrice.trim() ? stripCommas(entryPrice.trim()) : null,
      targetPrice: targetPrice.trim() ? stripCommas(targetPrice.trim()) : null,
    });
    if (pendingOutcome) {
      setOutcome(pendingOutcome);
      setPendingOutcome(null);
    }
    setEditing(false);
  };

  const handleOutcomeQuick = (v: HoldingNoteOutcome | null) => {
    setPendingOutcome(v);
    clearGraceTimer();
    graceTimerRef.current = setTimeout(async () => {
      setOutcome(v);
      setPendingOutcome(null);
      await onUpdate(note.id, { outcome: v });
    }, 3000);
  };

  const cancelOutcomeQuick = () => {
    clearGraceTimer();
    setPendingOutcome(null);
  };

  const handleCancel = () => {
    setContent(note.content);
    setOutcome(note.outcome);
    setEntryPrice(formatNotePrice(note.entryPrice));
    setTargetPrice(formatNotePrice(note.targetPrice));
    setEditing(false);
  };

  const dateStr = new Date(note.createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {!editing && pendingOutcome && (
            <div className="flex items-center gap-1">
              <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${OUTCOME_CLASS[pendingOutcome]}`}>
                {OUTCOME_LABELS[pendingOutcome]}
              </span>
              <button
                type="button"
                onClick={cancelOutcomeQuick}
                className="rounded px-1.5 py-0.5 text-xs font-medium text-text-secondary hover:bg-muted"
              >
                취소
              </button>
            </div>
          )}
          {!editing && !pendingOutcome && !outcome && (
            <OutcomePicker value={null} onChange={handleOutcomeQuick} />
          )}
          {!editing && !pendingOutcome && outcome && (
            <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${OUTCOME_CLASS[outcome]}`}>
              {OUTCOME_LABELS[outcome]}
            </span>
          )}
          {note.isDelisted && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-text-secondary">
              상장폐지
            </span>
          )}
          <span className="text-xs text-text-secondary">{dateStr}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {editing ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleSave}
                disabled={isUpdating}
              >
                <Save className="h-3.5 w-3.5 text-primary" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleCancel}
              >
                <X className="h-3.5 w-3.5 text-text-secondary" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setEditing(true)}
              >
                <Pencil className="h-3.5 w-3.5 text-text-secondary" />
              </Button>
              <ConfirmDialog
                triggerLabel={<Trash2 className="h-3.5 w-3.5" />}
                triggerVariant="ghost"
                triggerSize="sm"
                title="노트 삭제"
                description="이 노트를 삭제하시겠습니까?"
                confirmLabel="삭제"
                onConfirm={() => onDelete(note.id)}
              />
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={1000}
            rows={3}
            className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSave();
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <OutcomePicker value={outcome} onChange={setOutcome} />
            <Input
              type="text"
              inputMode="numeric"
              placeholder="매수가"
              value={entryPrice}
              onChange={(e) => setEntryPrice(formatWithCommas(e.target.value))}
              className="h-7 w-24 px-2 text-xs"
            />
            <Input
              type="text"
              inputMode="numeric"
              placeholder="목표가"
              value={targetPrice}
              onChange={(e) => setTargetPrice(formatWithCommas(e.target.value))}
              className="h-7 w-24 px-2 text-xs"
            />
          </div>
        </div>
      ) : (
        <>
          <p className="whitespace-pre-wrap text-text-primary">{note.content}</p>
          {(note.entryPrice || note.targetPrice) && (
            <div className="flex gap-3 text-xs text-text-secondary">
              {note.entryPrice && (
                <span>매수가 {formatNotePrice(note.entryPrice)}</span>
              )}
              {note.targetPrice && (
                <span>목표가 {formatNotePrice(note.targetPrice)}</span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface HoldingNoteModalProps {
  portfolioId: string;
  holdingId: number;
  assetId: number;
  ticker: string;
  assetName: string;
}

export function HoldingNoteModal({
  portfolioId,
  holdingId,
  assetId,
  ticker,
  assetName,
}: HoldingNoteModalProps) {
  const [open, setOpen] = useState(false);
  const { data: notes } = useAssetNotes(assetId, open);
  const create = useCreateHoldingNote(portfolioId, holdingId, assetId);
  const update = useUpdateHoldingNote(assetId);
  const remove = useDeleteHoldingNote(assetId);

  const noteCount = notes?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="relative" />
        }
      >
        <FileText className="mr-1 h-3.5 w-3.5" />
        노트
        {noteCount > 0 && (
          <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
            {noteCount}
          </span>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {assetName}{" "}
            <span className="font-normal text-text-secondary">{ticker}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <NoteForm
            onSubmit={async ({ content, outcome, entryPrice, targetPrice }) => {
              await create.mutateAsync({ content, outcome, entryPrice, targetPrice });
            }}
            isPending={create.isPending}
          />

          <div className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-1">
            {notes && notes.length > 0 ? (
              notes.map((m) => (
                <NoteItem
                  key={m.id}
                  note={m}
                  onUpdate={async (noteId, body) => {
                    await update.mutateAsync({ noteId, body });
                  }}
                  onDelete={async (noteId) => {
                    await remove.mutateAsync(noteId);
                  }}
                  isUpdating={update.isPending}
                />
              ))
            ) : (
              <div className="py-8 text-center text-sm text-text-secondary">
                등록된 노트가 없습니다.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
