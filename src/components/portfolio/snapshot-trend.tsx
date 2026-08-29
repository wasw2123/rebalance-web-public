"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { formatMoney } from "@/lib/format";
import { useSnapshots, useMemos, useUpdateMemo, useDeleteMemo } from "@/hooks/portfolios";
import type { Currency, PortfolioSnapshotResponse, PortfolioHistoryMemoResponse } from "@/types/api";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Pencil, Trash2, Save, X } from "lucide-react";
import { MemoManager } from "./memo-manager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SnapshotTrend({
  portfolioId,
  currency,
}: {
  portfolioId: string;
  currency: Currency;
}) {
  const { data: snapshots, isLoading } = useSnapshots(portfolioId);
  const { data: memos } = useMemos(portfolioId);
  const updateMemo = useUpdateMemo(portfolioId);
  const deleteMemo = useDeleteMemo(portfolioId);
  
  const [hoveredSnapshot, setHoveredSnapshot] =
    useState<PortfolioSnapshotResponse | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] =
    useState<PortfolioSnapshotResponse | null>(null);

  // 데이터 로드 시 기본값으로 가장 최근(마지막) 스냅샷을 선택 상태로 둠
  useEffect(() => {
    if (snapshots && snapshots.length > 0 && !selectedSnapshot) {

      setTimeout(() => setSelectedSnapshot(snapshots[snapshots.length - 1]), 0);
    }
  }, [snapshots, selectedSnapshot]);

  const activeSnapshot = hoveredSnapshot || selectedSnapshot;

  const [editingMemoId, setEditingMemoId] = useState<number | null>(null);
  const [editMemoContent, setEditMemoContent] = useState("");

  const startEditMemo = (m: PortfolioHistoryMemoResponse) => {
    setEditingMemoId(m.id);
    setEditMemoContent(m.content);
  };

  const handleUpdateMemo = async (id: number) => {
    if (!editMemoContent.trim()) return;
    await updateMemo.mutateAsync({ memoId: id, body: { content: editMemoContent.trim() } });
    setEditingMemoId(null);
  };

  const handleDeleteMemo = async (id: number) => {
    if (confirm("메모를 삭제하시겠습니까?")) {
      await deleteMemo.mutateAsync(id);
    }
  };

  const svgRef = useRef<SVGSVGElement>(null);

  // 차트 크기 상수
  const width = 300;
  const height = 140;
  const paddingX = 10;
  const paddingY = 20;

  const { points, areaPath, linePath, markers } = useMemo(() => {
    if (!snapshots || snapshots.length < 2) {
      return {
        points: [],
        areaPath: "",
        linePath: "",
        markers: [],
      };
    }

    const minTotal = Math.min(...snapshots.map((s) => s.totalValue));
    const maxTotal = Math.max(...snapshots.map((s) => s.totalValue));

    // Y축 범위를 살짝 여유있게
    const range = maxTotal - minTotal || 1;
    const yMin = Math.max(0, minTotal - range * 0.1);
    const yMax = maxTotal + range * 0.1;

    const getX = (index: number) =>
      paddingX + (index / (snapshots.length - 1)) * (width - paddingX * 2);

    const getY = (value: number) =>
      height - paddingY - ((value - yMin) / (yMax - yMin)) * (height - paddingY * 2);

    const pts = snapshots.map((s, i) => ({
      x: getX(i),
      y: getY(s.totalValue),
      snapshot: s,
    }));

    const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

    // 아래를 채울 경로 (그라데이션용)
    const area = `${d} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`;

    const mks = pts.filter((p) => p.snapshot.isMarker);

    return {
      points: pts,
      areaPath: area,
      linePath: d,
      markers: mks,
    };
  }, [snapshots]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!snapshots || snapshots.length < 2 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    
    // 가장 가까운 점 찾기
    const closest = points.reduce((prev, curr) =>
      Math.abs(curr.x - x) < Math.abs(prev.x - x) ? curr : prev
    );
    setHoveredSnapshot(closest.snapshot);
  };

  const handlePointerLeave = () => {
    setHoveredSnapshot(null);
  };

  const handleClick = () => {
    if (hoveredSnapshot) {
      setSelectedSnapshot(hoveredSnapshot);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col overflow-hidden rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-text-primary">자산 추이</h2>
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="mt-2 h-[200px] w-full rounded-xl" />
        <Skeleton className="mt-4 h-16 w-full rounded-md" />
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold text-text-primary">자산 추이</h2>
        <MemoManager portfolioId={portfolioId} />
      </div>

      {!snapshots || snapshots.length < 2 ? (
        <div className="mt-2 flex h-[200px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/10 px-4 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <LineChart className="h-5 w-5 text-text-secondary" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-text-primary">
              아직 충분한 기록이 없습니다
            </span>
            <span className="text-xs text-text-secondary">
              자산 추이를 보려면 2일 이상의 기록이 필요합니다.
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="relative mt-2 flex justify-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${width} ${height}`}
              className="w-full touch-none overflow-visible cursor-pointer"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              onClick={handleClick}
            >
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>

              {/* 그라데이션 영역 */}
              <path d={areaPath} fill="url(#trendGradient)" />

              {/* 선 */}
              <path
                d={linePath}
                fill="none"
                stroke="var(--primary)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 마커 (isMarker === true) - 자동 기록 */}
              {markers.map((m, i) => (
                <circle
                  key={`marker-${i}`}
                  cx={m.x}
                  cy={m.y}
                  r={4}
                  fill="var(--card)"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  className="pointer-events-none"
                />
              ))}

              {/* 메모가 있는 날짜 마커 (다이아몬드 형태) */}
              {points
                .filter((p) => memos?.some((m) => m.memoDate === p.snapshot.snapshotDate))
                .map((m, i) => (
                  <rect
                    key={`memo-marker-${i}`}
                    x={m.x - 3.5}
                    y={m.y - 3.5}
                    width={7}
                    height={7}
                    transform={`rotate(45 ${m.x} ${m.y})`}
                    fill="var(--primary)"
                    className="pointer-events-none"
                  />
                ))}

              {/* 호버/선택 상태 표시 */}
              {activeSnapshot && (
                <g className="pointer-events-none transition-opacity">
                  {points
                    .filter((p) => p.snapshot === activeSnapshot)
                    .map((p) => (
                      <g key="hover-point">
                        <line
                          x1={p.x}
                          y1={paddingY / 2}
                          x2={p.x}
                          y2={height}
                          stroke="var(--border)"
                          strokeDasharray="4 4"
                        />
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={5}
                          fill="var(--primary)"
                        />
                      </g>
                    ))}
                </g>
              )}
            </svg>

            {/* 툴팁 (HTML 기반) */}
            <div className="absolute top-0 flex h-full w-full pointer-events-none flex-col justify-end">
              <div className="flex justify-between px-2 text-xs text-text-secondary">
                <span>{snapshots[0].snapshotDate}</span>
                <span>{snapshots[snapshots.length - 1].snapshotDate}</span>
              </div>
            </div>
          </div>

          {/* 선택된 스냅샷 상세 정보 (하단에 표시) */}
          <div className="mt-4 min-h-[4rem] rounded-md bg-muted/30 p-3 text-sm">
            {activeSnapshot ? (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <span className="font-medium text-text-primary">
                    {activeSnapshot.snapshotDate}
                  </span>
                  <span className="font-bold text-text-primary">
                    {formatMoney(activeSnapshot.totalValue, currency)}
                  </span>
                </div>
                {memos?.filter((m) => m.memoDate === activeSnapshot.snapshotDate).map((m) => (
                  <div key={m.id} className="mt-1 flex items-center justify-between text-xs text-text-secondary group">
                    {editingMemoId === m.id ? (
                      <div className="flex w-full items-center gap-2">
                        <Input
                          value={editMemoContent}
                          onChange={(e) => setEditMemoContent(e.target.value)}
                          className="h-7 flex-1 px-2 text-xs"
                          onKeyDown={(e) => e.key === "Enter" && handleUpdateMemo(m.id)}
                          autoFocus
                        />
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => handleUpdateMemo(m.id)}>
                          <Save className="h-3.5 w-3.5 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setEditingMemoId(null)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span>📝 {m.content}</span>
                        <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => startEditMemo(m)}>
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6 hover:text-destructive" onClick={() => handleDeleteMemo(m.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {activeSnapshot.holdingsDelta &&
                  activeSnapshot.holdingsDelta.length > 0 && (
                    <div className="mt-1 flex flex-col gap-0.5 text-xs">
                      {activeSnapshot.holdingsDelta.map((d, i) => (
                        <span key={i} className={d.quantityDelta > 0 ? "text-danger" : "text-primary"}>
                          {d.nameKo} {d.quantityDelta > 0 ? "매수" : "매도"} {Math.abs(d.quantityDelta)}주
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-text-secondary opacity-70">
                그래프를 클릭해 기록을 확인하세요.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
