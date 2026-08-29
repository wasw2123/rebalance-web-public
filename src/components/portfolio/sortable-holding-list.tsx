"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

import type { Currency, HoldingBrief, HoldingStatus } from "@/types/api";
import { HoldingRow } from "./holding-row";

/** dnd-kit 바인딩을 만들어 HoldingRow에 주입한다. 드래그는 핸들에서만 시작(listeners). */
function SortableHoldingRow({
  portfolioId,
  holding,
  currency,
  holdingStatus,
  deviationThreshold,
  weightBarMax,
  weightMode,
  onTargetPctChange,
  portfolioStockRatio,
  onNoteOpen,
}: {
  portfolioId: string;
  holding: HoldingBrief;
  currency: Currency;
  holdingStatus?: HoldingStatus | null;
  deviationThreshold?: number;
  weightBarMax?: number;
  weightMode?: "relative" | "absolute";
  onTargetPctChange?: (holdingId: number, value: number) => void;
  portfolioStockRatio?: number;
  onNoteOpen?: () => void;
}) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: holding.id });

  const dragHandle = (
    <button
      type="button"
      aria-label={`${holding.ticker} 순서 변경 핸들`}
      className="flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded text-text-secondary hover:bg-muted active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="size-4" />
    </button>
  );

  return (
    <HoldingRow
      portfolioId={portfolioId}
      holding={holding}
      currency={currency}
      containerRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : undefined,
        zIndex: isDragging ? 10 : undefined,
      }}
      dragHandle={dragHandle}
      holdingStatus={holdingStatus}
      deviationThreshold={deviationThreshold}
      weightBarMax={weightBarMax}
      weightMode={weightMode}
      onTargetPctChange={onTargetPctChange}
      portfolioStockRatio={portfolioStockRatio}
      onNoteOpen={onNoteOpen}
    />
  );
}

/**
 * 드래그 재정렬 가능한 보유 종목 리스트(그룹 단위). 세로축으로만 이동하며, 드롭 시 이 그룹의
 * 새 ID 순서를 onReorder로 올려보낸다 — 상위(PortfolioDetail)에서 다른 그룹과 합쳐
 * 전체 ID로 PUT한다(재정렬 API는 전수 전송이 전제).
 */
export function SortableHoldingList({
  portfolioId,
  currency,
  holdings,
  onReorder,
  holdingStatusMap,
  deviationThreshold,
  weightBarMax,
  weightMode,
  onTargetPctChange,
  portfolioStockRatio,
  onNoteOpen,
}: {
  portfolioId: string;
  currency: Currency;
  holdings: HoldingBrief[];
  onReorder: (orderedIds: number[]) => void;
  holdingStatusMap?: Map<number, HoldingStatus>;
  deviationThreshold?: number;
  weightBarMax?: number;
  weightMode?: "relative" | "absolute";
  onTargetPctChange?: (holdingId: number, value: number) => void;
  portfolioStockRatio?: number;
  onNoteOpen?: (holding: HoldingBrief) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = holdings.map((h) => h.id);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(Number(active.id));
    const to = ids.indexOf(Number(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(ids, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {holdings.map((h) => (
            <SortableHoldingRow
              key={h.id}
              portfolioId={portfolioId}
              holding={h}
              currency={currency}
              holdingStatus={holdingStatusMap?.get(h.id)}
              deviationThreshold={deviationThreshold}
              weightBarMax={weightBarMax}
              weightMode={weightMode}
              onTargetPctChange={onTargetPctChange}
              portfolioStockRatio={portfolioStockRatio}
              onNoteOpen={() => onNoteOpen?.(h)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
