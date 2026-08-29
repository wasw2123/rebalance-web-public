"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useUpdatePortfolio, useDeletePortfolio } from "@/hooks/portfolios";
import type { PortfolioDetailResponse } from "@/types/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "./confirm-dialog";

export function PortfolioSettingsPage({
  portfolio,
  weightMode,
  onModeChange,
}: {
  portfolio: PortfolioDetailResponse;
  weightMode: "relative" | "absolute";
  onModeChange: (mode: "relative" | "absolute") => void;
}) {
  const router = useRouter();
  const update = useUpdatePortfolio(portfolio.id);
  const deletePortfolio = useDeletePortfolio();

  const [name, setName] = useState(portfolio.name);
  const [deviationAlert, setDeviationAlert] = useState(
    portfolio.deviationAlertEnabled ?? true,
  );

  const saveName = () => {
    const v = name.trim();
    if (v && v !== portfolio.name) update.mutate({ name: v });
  };

  const toggleDeviationAlert = (next: boolean) => {
    setDeviationAlert(next);
    update.mutate({ deviationAlertEnabled: next });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="pf-name">포트폴리오 이름</Label>
            <Input
              id="pf-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveName();
              }}
              aria-label="포트폴리오 이름"
              className="max-w-sm"
            />
          </div>

          <div className="space-y-3">
            <Label className="block">비중 모드</Label>
            <div className="inline-flex rounded-lg border border-border">
              <button
                type="button"
                onClick={() => onModeChange("absolute")}
                className={`rounded-l-lg px-4 py-2 text-sm font-medium transition-colors ${
                  weightMode === "absolute"
                    ? "bg-primary text-primary-foreground"
                    : "text-text-secondary hover:bg-muted"
                }`}
              >
                절대 비중
              </button>
              <button
                type="button"
                onClick={() => onModeChange("relative")}
                className={`rounded-r-lg px-4 py-2 text-sm font-medium transition-colors ${
                  weightMode === "relative"
                    ? "bg-primary text-primary-foreground"
                    : "text-text-secondary hover:bg-muted"
                }`}
              >
                상대 비중
              </button>
            </div>
            <p className="whitespace-pre-line text-xs text-text-secondary">
              {weightMode === "absolute"
                ? "각 종목의 목표 비율(%)을 직접 입력합니다. 남은 비중은 현금으로 자동 배분됩니다."
                : "종목 간 가중치 비율로 비중을 자동 계산합니다.\n전체 주식/현금 비율은 슬라이더로 조절합니다."}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pf-notify">괴리 알림</Label>
              <Switch
                id="pf-notify"
                checked={deviationAlert}
                onChange={(e) => toggleDeviationAlert((e.target as HTMLInputElement).checked)}
                aria-label="괴리 알림"
              />
            </div>
            <p className="text-xs text-text-secondary">
              괴리율이 임계치를 넘으면 알림을 보냅니다. 장 시작 30분 후 하루 1회 발송됩니다.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-destructive">
                포트폴리오 삭제
              </p>
              <p className="mt-0.5 text-xs text-text-secondary">
                삭제하면 보유 종목과 기록이 모두 사라집니다.
              </p>
            </div>
            <ConfirmDialog
              triggerLabel="포트폴리오 삭제"
              triggerVariant="destructive"
              title="포트폴리오 삭제"
              description="이 포트폴리오와 보유 종목이 모두 삭제됩니다. 계속할까요?"
              onConfirm={async () => {
                await deletePortfolio.mutateAsync(portfolio.id);
                router.push("/portfolios");
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
