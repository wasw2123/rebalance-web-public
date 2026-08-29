"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { SortableSection } from "./sortable-section";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Settings } from "lucide-react";

import {
  usePortfolio,
  usePortfolioStatus,
  useRefreshPrices,
  useReorderHoldings,
  useApplyRebalanceGuide,
} from "@/hooks/portfolios";
import { queryKeys } from "@/hooks/queryKeys";
import * as portfoliosApi from "@/lib/api/portfolios";
import { formatMoney, toNumber, pct, isExceeded, getDisplayName } from "@/lib/format";
import { partitionHoldings } from "@/lib/holdings";
import { getErrorMessage } from "@/lib/errors";
import { buildGuidePlan } from "@/lib/guide-plan";
import type {
  HoldingStatus,
  PortfolioStatus,
} from "@/types/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DeviationBadge } from "@/components/rebalance/deviation-badge";
import { SimulateModal } from "@/components/rebalance/simulate-modal";
import { AllocationDonut } from "@/components/rebalance/allocation-donut";
import { SnapshotTrend } from "./snapshot-trend";
import { AddHoldingModal } from "./add-holding-modal";
import { ConfirmDialog } from "./confirm-dialog";
import { PortfolioSettings } from "./portfolio-settings";
import { RebalanceGuideCard } from "./rebalance-guide-card";
import { SortableHoldingList } from "./sortable-holding-list";
import { StrategySummary } from "./strategy-summary";
import { HoldingNotePanel, type NoteTarget } from "./holding-note-panel";
import { RecentNotesCard } from "./recent-notes-card";

/**
 * 포트폴리오 상세 — 설정·종목·리밸런싱 가이드를 한 화면에서 확인·수정한다.
 * usePortfolioStatus로 실제/목표 비중과 매매 가이드를 자동 계산해 종목 행에 통합 표시.
 */
export function PortfolioDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const { data: portfolio, isLoading, isError, error } = usePortfolio(id);
  const { data: status, isLoading: isStatusLoading } = usePortfolioStatus(id);
  const refreshPrices = useRefreshPrices(id);
  const reorder = useReorderHoldings(id);
  const applyGuide = useApplyRebalanceGuide(id);
  const [weightMode, setWeightAllocationMode] = useState<"relative" | "absolute">("absolute");
  const [widgetOrder, setWidgetOrder] = useState(["notes", "guide", "strategy", "allocation", "trend"]);
  const [activeNoteTarget, setActiveNoteTarget] = useState<NoteTarget | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`portfolio-widget-order-${id}`);
      if (saved) {
        try { 
          let parsed = JSON.parse(saved);
          const requiredWidgets = ["strategy", "guide", "allocation", "trend"];
          const hasAllWidgets = requiredWidgets.every((w) => parsed.includes(w));
          if (parsed.includes("donut") || !hasAllWidgets) {
            parsed = requiredWidgets;
            localStorage.setItem(`portfolio-widget-order-${id}`, JSON.stringify(parsed));
          }
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setWidgetOrder(parsed); 
        } catch {}
      }
    }
  }, [id]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id && over) {
      setWidgetOrder((items) => {
        const oldIndex = items.indexOf(String(active.id));
        const newIndex = items.indexOf(String(over.id));
        const newOrder = arrayMove(items, oldIndex, newIndex);
        localStorage.setItem(`portfolio-widget-order-${id}`, JSON.stringify(newOrder));
        return newOrder;
      });
    }
  };

  const [validationError, setValidationError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`portfolio-allocation-mode-${id}`);
      if (saved === "relative" || saved === "absolute") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setWeightAllocationMode(saved);
        return;
      }
    }
    if (portfolio?.weightMode) {
      setWeightAllocationMode(portfolio.weightMode);
    }
  }, [id, portfolio?.weightMode]);

  const handleTargetPctChange = async (holdingId: number, value: number) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      if (!portfolio) return;
      const activeHoldings = portfolio.holdings.filter((h) => !h.isLongTerm);
    const percentages = activeHoldings.map((h) => {
      const isModified = h.id === holdingId;
      if (isModified) {
        return { holdingId: h.id, percentage: value };
      }
      
      const el = document.getElementById(`target-pct-${h.id}`) as HTMLInputElement | null;
      if (el && !isNaN(parseFloat(el.value))) {
        return { holdingId: h.id, percentage: parseFloat(el.value) };
      }

      const fallback = h.absTargetPct != null ? Number(h.absTargetPct) : 0;
        
      return { holdingId: h.id, percentage: fallback };
    });

    const totalStockRatio = Number(
      percentages.reduce((sum, p) => sum + Number(p.percentage), 0).toFixed(2)
    );

    if (totalStockRatio > 100) {
      setValidationError("주식 비중의 합이 100%를 초과할 수 없습니다.");
      return;
    }

    setValidationError(null);

    try {
      await portfoliosApi.updateHolding(id, holdingId, { absTargetPct: value });

      queryClient.invalidateQueries({ queryKey: queryKeys.portfolios.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolios.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolios.status(id) });
    } catch (err: unknown) {
      console.error("Failed to save target percent", err);
      // 서버 에러 메시지가 있으면 표시
      const error = err as { response?: { data?: { message?: string } } };
      if (error.response?.data?.message) {
        setValidationError(error.response.data.message);
      }
    }
  }, 800);
};

  // 부분 리밸런싱: 체크 해제된 종목은 추천 수량 적용에서 제외된다.
  // 체크박스 상태는 "이번 적용에 무엇을 포함할지"를 정하는 일시적 선택이라
  // 페이지 이탈 시 사라져도 무방 (백엔드/영속화 없음).
  const [excludedIds, setExcludedIds] = useState<Set<number>>(new Set());

  const toggleExclude = (holdingId: number) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(holdingId)) {
        next.delete(holdingId);
      } else {
        next.add(holdingId);
      }
      return next;
    });
  };

  const holdingStatusMap = useMemo(
    () =>
      status
        ? new Map<number, HoldingStatus>(
            status.holdings.map((h) => [h.holdingId, h]),
          )
        : undefined,
    [status],
  );

  const guidePlan = useMemo(
    () => buildGuidePlan(portfolio ?? null, status ?? null, excludedIds),
    [portfolio, status, excludedIds],
  );

  // 종목이 많아 개별 비중이 작을 때 막대가 너무 짧아 보이므로, 활성 종목의 최대
  // 목표/실제 비중에 헤드룸을 더한 값으로 막대 스케일을 줄인다(폭 활용 + 간격 가독성).
  const weightBarMax = useMemo(
    () => computeWeightBarMax(status ?? null),
    [status],
  );

  const hasOriginalUpdates = useMemo(() => {
    if (!status) return false;
    return status.holdings.some((h) => h.action != null && h.action !== "HOLD");
  }, [status]);

  if (isLoading) {
    return <PortfolioDetailSkeleton />;
  }

  if (isError) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(error)}
        </p>
      </main>
    );
  }

  if (!portfolio) return null;

  const { currency } = portfolio;
  const hasPendingPrice = portfolio.holdings.some(
    (h) => h.currentPrice == null || h.currentValue == null,
  );
  const { active, longTerm } = partitionHoldings(portfolio.holdings);
  const activeIds = active.map((h) => h.id);
  const longTermIds = longTerm.map((h) => h.id);

  // 도넛 차트 세그먼트 데이터 구성
  // chart CSS 변수 5종 순환 (종목 6개 이상은 색 중복 — MVP 허용)
  const CHART_COLORS = [
    "--chart-1",
    "--chart-2",
    "--chart-3",
    "--chart-4",
    "--chart-5",
  ] as const;
  const donutSegments = status
    ? [
        ...status.holdings
          .filter((s) => {
            const h = portfolio.holdings.find((x) => x.id === s.holdingId);
            return h && !h.isLongTerm;
          })
          .map((s, i) => {
            const h = portfolio.holdings.find((x) => x.id === s.holdingId)!;
            return {
              id: s.holdingId,
              label: getDisplayName(h),
              actualPct: toNumber(s.actualPct),
              targetPct: s.targetPct != null ? toNumber(s.targetPct) : null,
              colorVar: CHART_COLORS[i % CHART_COLORS.length],
            };
          }),
        {
          id: "cash" as const,
          label: "현금",
          actualPct: toNumber(status.actualCashRatio),
          targetPct: toNumber(status.targetCashRatio),
          colorVar: "--muted-foreground",
        },
      ]
    : [];


      return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6">
      {/* 글로벌 헤더 포털: 뒤로가기 버튼(좌측), 타이틀(중앙) */}
      {mounted && typeof window !== "undefined" ? (
        <>
          {document.getElementById("header-full-portal") && createPortal(
            <div className="mx-auto w-full h-full max-w-[1100px] px-4 sm:px-6 pointer-events-none">
              <div className="flex w-full h-full items-center justify-start pointer-events-auto">
                  <Link
                  href="/portfolios"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                  aria-label="목록으로 돌아가기"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6"/>
                  </svg>
                </Link>
              </div>
            </div>,
            document.getElementById("header-full-portal")!
          )}
          {(!document.getElementById("header-center-portal") || !document.getElementById("header-full-portal")) && (
            <div className="mb-6 flex items-center gap-2 xl:hidden">
              <Link
                href="/portfolios"
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                aria-label="목록으로 돌아가기"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </Link>
              <h2 className="text-lg font-semibold text-text-primary">{portfolio.name}</h2>
            </div>
          )}
          {document.getElementById("header-center-portal") && createPortal(
            <h2 className="text-lg font-semibold text-text-primary">{portfolio.name}</h2>,
            document.getElementById("header-center-portal")!
          )}
        </>
      ) : (
        <div className="mb-6 flex items-center gap-2 xl:hidden">
          <Link
            href="/portfolios"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            aria-label="목록으로 돌아가기"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </Link>
          <h2 className="text-lg font-semibold text-text-primary">{portfolio.name}</h2>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:items-start lg:grid-cols-[1fr_320px]">
        {/* Left Column (Main): Summary + Holdings List */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-text-secondary">총 평가액 · {currency}</p>
              <p className="mt-0.5 text-4xl font-bold tracking-tight text-text-primary">
                {formatMoney(portfolio.totalValue, currency)}
              </p>
              <div className="mt-1 text-base text-text-secondary">
                <p>
                  주식
                  <span className="ml-3 font-medium text-text-primary">
                    {formatMoney(portfolio.totalStockValue, currency)}
                  </span>
                  {status && (
                    <span className="ml-3">
                      {pct(status.actualStockRatio)}
                    </span>
                  )}
                </p>
                <p>
                  현금
                  <span className="ml-3 font-medium text-text-primary">
                    {formatMoney(portfolio.cashBalance, currency)}
                  </span>
                  {status && (
                    <span className="ml-3">
                      {pct(status.actualCashRatio)}
                    </span>
                  )}
                </p>
              </div>
              {status && (
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`text-base ${
                      isExceeded(
                        status.stockDeviationPct,
                        portfolio.deviationThreshold,
                      )
                        ? "text-warning font-medium"
                        : "text-text-secondary"
                    }`}
                  >
                    괴리율 {Number(Math.abs(toNumber(status.stockDeviationPct)).toFixed(2)).toString()}%
                  </span>
                  <DeviationBadge exceeded={status.isRebalanceNeeded} />
                </div>
              )}
            </div>
            <PortfolioSettings
              portfolio={portfolio}
              weightMode={weightMode}
              targetStockRatio={status ? toNumber(status.targetStockRatio) : undefined}
              trailing={
                <Link
                  href={`/portfolios/${id}/settings`}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm text-text-secondary transition-colors hover:bg-accent hover:text-text-primary"
                >
                  <Settings className="size-4" />
                  설정
                </Link>
              }
            />
          </div>
          <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-text-primary">보유 종목</h2>
              </div>
              <div className="flex items-center gap-2">
                {hasPendingPrice && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={refreshPrices.isPending}
                    onClick={() => refreshPrices.mutate()}
                  >
                    {refreshPrices.isPending ? "갱신 중…" : "가격 새로고침"}
                  </Button>
                )}
                {hasOriginalUpdates && guidePlan != null && (
                  <ConfirmDialog
                    triggerLabel="추천 수량 적용"
                    triggerVariant="outline"
                    triggerDisabled={guidePlan.updates.length === 0}
                    title="추천 수량 일괄 적용"
                    description={`리밸런싱 가이드 기준으로 ${guidePlan.updates.length}개 종목의 수량을 변경합니다. 계속할까요?`}
                    confirmLabel="적용"
                    confirmVariant="default"
                    onConfirm={() =>
                      applyGuide.mutate({
                        updates: guidePlan.updates,
                        newCashBalance: guidePlan.cashBalance,
                      })
                    }
                  />
                )}
                {status && (
                  <SimulateModal
                    portfolioId={id}
                    currency={currency}
                    holdings={portfolio.holdings}
                  />
                )}
                <AddHoldingModal
                  portfolioId={id}
                  currency={currency}
                  weightMode={weightMode}
                />
              </div>
            </div>

            {validationError && (
              <div className="bg-destructive/15 px-4 py-2.5 text-sm font-medium text-destructive border-b border-destructive/20">
                {validationError}
              </div>
            )}

            {portfolio.holdings.length === 0 ? (
              <p className="px-4 py-6 text-sm text-text-secondary">
                아직 보유 종목이 없습니다. &apos;종목 추가&apos;로 시작하세요.
              </p>
            ) : (
              <>
                {active.length > 0 && (
                  <SortableHoldingList
                    portfolioId={id}
                    currency={currency}
                    holdings={active}
                    onReorder={(orderedActive) =>
                      reorder.mutate([...orderedActive, ...longTermIds])
                    }
                    holdingStatusMap={holdingStatusMap}
                    deviationThreshold={status?.deviationThreshold}
                    weightBarMax={weightBarMax}
                    weightMode={weightMode}
                    onTargetPctChange={handleTargetPctChange}
                    portfolioStockRatio={portfolio.stockRatio}
                    onNoteOpen={(h) => setActiveNoteTarget({
                      portfolioId: id,
                      holdingId: h.id,
                      assetId: h.assetId,
                      ticker: h.ticker,
                      assetName: h.nameKo,
                      currentPrice: h.currentPrice,
                      quantity: h.quantity,
                      currency,
                    })}
                  />
                )}

                {longTerm.length > 0 && (
                  <div className="border-t border-border/60">
                    <p className="px-4 pb-1 pt-3 text-xs font-semibold text-text-secondary">
                      리밸런싱 제외 종목
                    </p>
                    <SortableHoldingList
                      portfolioId={id}
                      currency={currency}
                      holdings={longTerm}
                      onReorder={(orderedLong) =>
                        reorder.mutate([...activeIds, ...orderedLong])
                      }
                      holdingStatusMap={holdingStatusMap}
                      deviationThreshold={status?.deviationThreshold}
                      weightMode={weightMode}
                      onTargetPctChange={handleTargetPctChange}
                      portfolioStockRatio={portfolio.stockRatio}
                      onNoteOpen={(h) => setActiveNoteTarget({
                        portfolioId: id,
                        holdingId: h.id,
                        assetId: h.assetId,
                        ticker: h.ticker,
                        assetName: h.nameKo,
                        currentPrice: h.currentPrice,
                        quantity: h.quantity,
                        currency,
                      })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Column (Sidebar): Widgets + Note Panel overlay */}
        <div className="relative flex flex-col gap-6 lg:sticky lg:top-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={widgetOrder} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-6">
                {widgetOrder.map((widgetId) => {
                  if (widgetId === "strategy") {
                    return (
                      <SortableSection key="strategy" id="strategy">
                        <StrategySummary portfolio={portfolio} />
                      </SortableSection>
                    );
                  }
                  if (widgetId === "guide") {
                    if (!status) return null;
                    return (
                      <SortableSection key="guide" id="guide">
                        <RebalanceGuideCard
                          portfolio={portfolio}
                          status={status}
                          excludedIds={excludedIds}
                          onToggleExclude={toggleExclude}
                          onApply={(updates, newCashBalance) => applyGuide.mutate({ updates, newCashBalance })}
                          isApplying={applyGuide.isPending}
                        />
                      </SortableSection>
                    );
                  }
                  if (widgetId === "allocation") {
                    return (
                      <SortableSection key="allocation" id="allocation">
                        {isStatusLoading ? (
                          <div className="flex flex-col overflow-hidden rounded-xl bg-card px-4 py-4 ring-1 ring-foreground/10">
                            <h2 className="mb-4 font-semibold text-text-primary">자산 구성</h2>
                            <AllocationDonutSkeleton />
                          </div>
                        ) : status && donutSegments.length > 0 ? (
                          <div className="flex flex-col overflow-hidden rounded-xl bg-card px-4 py-4 ring-1 ring-foreground/10">
                            <h2 className="mb-4 font-semibold text-text-primary">자산 구성</h2>
                            <AllocationDonut segments={donutSegments} />
                          </div>
                        ) : null}
                      </SortableSection>
                    );
                  }
                  if (widgetId === "notes") {
                    return (
                      <SortableSection key="notes" id="notes">
                        <RecentNotesCard
                          onNoteClick={(note) => {
                            if (note.assetId == null) return;
                            const h = portfolio.holdings.find((x) => x.assetId === note.assetId);
                            setActiveNoteTarget({
                              portfolioId: id,
                              holdingId: h?.id ?? 0,
                              assetId: note.assetId,
                              ticker: note.ticker,
                              assetName: note.assetName,
                              currentPrice: h?.currentPrice ?? null,
                              quantity: h?.quantity ?? 0,
                              currency,
                            });
                          }}
                        />
                      </SortableSection>
                    );
                  }
                  if (widgetId === "trend") {
                    return (
                      <SortableSection key="trend" id="trend">
                        <SnapshotTrend portfolioId={id} currency={currency} />
                      </SortableSection>
                    );
                  }
                  return null;
                })}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>

      {activeNoteTarget && (
        <div className="fixed top-14 right-0 bottom-0 z-40 w-full max-w-lg animate-in slide-in-from-right duration-300">
          <div className="flex h-full flex-col border-l border-border bg-background shadow-2xl">
            <HoldingNotePanel
              target={activeNoteTarget}
              onClose={() => setActiveNoteTarget(null)}
            />
          </div>
        </div>
      )}
    </main>
  );
}

function computeWeightBarMax(status: PortfolioStatus | null): number {
  if (!status) return 100;
  const pcts = status.holdings
    .filter((h) => !h.isLongTerm)
    .flatMap((h) => [toNumber(h.targetPct), toNumber(h.actualPct)])
    .filter((p) => p > 0);
  if (pcts.length === 0) return 100;
  const max = Math.max(...pcts);
  return Math.min(100, Math.max(max * 1.15, 5));
}

// buildGuidePlan은 src/lib/guide-plan.ts 로 추출됨 (단위 테스트 가능한 순수 함수)

function AllocationDonutSkeleton() {
  return (
    <div className="flex flex-col items-center gap-6">
      <Skeleton className="h-[140px] w-[140px] rounded-full" />
      <div className="mt-2 flex w-full flex-col gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-3 w-3 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** 상세 로딩 시 헤더(총 평가액)·설정·종목 행 윤곽을 모사한다. */
function PortfolioDetailSkeleton() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Skeleton className="h-4 w-12" />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-48" />
      </div>
      <Skeleton className="mt-6 h-24 w-full" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
    </main>
  );
}
