"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  useAssetNotes,
  useCreateHoldingNote,
  useUpdateHoldingNote,
  useDeleteHoldingNote,
} from "@/hooks/notes";
import { formatMoney } from "@/lib/format";
import type { Currency } from "@/types/api";
import { NoteForm, NoteItem } from "./holding-note-modal";

export interface NoteTarget {
  portfolioId: string;
  holdingId: number;
  assetId: number;
  ticker: string;
  assetName: string;
  currentPrice: number | string | null;
  quantity: number;
  currency: Currency;
}

export function HoldingNotePanel({
  target,
  onClose,
}: {
  target: NoteTarget;
  onClose: () => void;
}) {
  const { portfolioId, holdingId, assetId, ticker, assetName, currentPrice, quantity, currency } = target;
  const { data: notes } = useAssetNotes(assetId);
  const create = useCreateHoldingNote(portfolioId, holdingId, assetId);
  const update = useUpdateHoldingNote(assetId);
  const remove = useDeleteHoldingNote(assetId);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-text-primary">{assetName}</p>
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <span>{ticker}</span>
            {currentPrice != null && (
              <>
                <span>·</span>
                <span>{formatMoney(currentPrice, currency)}</span>
              </>
            )}
            <span>·</span>
            <span>{quantity}주</span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onClose}
          aria-label="노트 닫기"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <NoteForm
          onSubmit={async ({ content, outcome, entryPrice, targetPrice }) => {
            await create.mutateAsync({ content, outcome, entryPrice, targetPrice });
          }}
          isPending={create.isPending}
        />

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
  );
}
