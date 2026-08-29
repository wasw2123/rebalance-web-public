"use client";

import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  simulateSchema,
  type SimulateInput,
  type SimulateValues,
} from "@/lib/validations/portfolio";
import { useSimulate, useApplyRebalanceGuide } from "@/hooks/portfolios";
import { getErrorMessage } from "@/lib/errors";
import { getDisplayName, formatMoney, formatAmountInput, toNumber, pct } from "@/lib/format";
import type { Currency, HoldingBrief, SimulateResponse } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ACTION_LABEL, ACTION_CLASS } from "./action";

export function SimulateForm({
  portfolioId,
  currency,
  holdings,
  onApplied,
}: {
  portfolioId: string;
  currency: Currency;
  holdings?: HoldingBrief[];
  onApplied?: () => void;
}) {
  const simulate = useSimulate(portfolioId);
  const applyGuide = useApplyRebalanceGuide(portfolioId);
  const [result, setResult] = useState<SimulateResponse | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SimulateInput, unknown, SimulateValues>({
    resolver: zodResolver(simulateSchema),
    defaultValues: { additionalCash: "", fullRebalance: true },
  });

  const amount = Number(useWatch({ control, name: "additionalCash" }));
  const canSubmit = Number.isFinite(amount) && amount > 0;

  const onSubmit = async (values: SimulateValues) => {
    try {
      const res = await simulate.mutateAsync({
        additionalCash: values.additionalCash,
        fullRebalance: values.fullRebalance,
      });
      setResult(res);
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  const handleApply = (res: SimulateResponse) => {
    if (!holdings) return;
    const qtyMap = new Map(holdings.map((h) => [h.id, h.quantity]));
    const updates = res.holdings
      .filter((h) => h.action !== "HOLD")
      .map((h) => ({
        holdingId: h.holdingId,
        quantity: Math.max(0, (qtyMap.get(h.holdingId) ?? 0) + h.actionShares),
      }));
    applyGuide.mutate(
      { updates, newCashBalance: toNumber(res.remainingCash) },
      { onSuccess: () => onApplied?.() },
    );
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="additionalCash">추가 불입 금액</Label>
          <Controller
            control={control}
            name="additionalCash"
            render={({ field }) => (
              <div className="relative">
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-text-secondary"
                >
                  {currency === "KRW" ? "₩" : "$"}
                </span>
                <Input
                  id="additionalCash"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  placeholder="예: 1,000,000"
                  aria-invalid={errors.additionalCash ? true : undefined}
                  value={formatAmountInput(String(field.value ?? ""))}
                  onChange={(e) =>
                    field.onChange(e.target.value.replace(/,/g, ""))
                  }
                  onBlur={field.onBlur}
                  className="pl-7"
                />
              </div>
            )}
          />
          {errors.additionalCash && (
            <p aria-live="polite" className="text-xs text-destructive">
              {errors.additionalCash.message}
            </p>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-text-primary">
          <Checkbox {...register("fullRebalance")} />
          전체 리밸런싱 (체크 해제 시 추가 현금만 배분)
        </label>

        <Button
          type="submit"
          disabled={!canSubmit || isSubmitting}
          className="w-full"
        >
          {isSubmitting ? "계산 중…" : "시뮬레이션"}
        </Button>
      </form>

      {result && (
        <SimulatePreview
          result={result}
          currency={currency}
          canApply={!!holdings}
          isApplying={applyGuide.isPending}
          onApply={() => handleApply(result)}
        />
      )}
    </div>
  );
}

function SimulatePreview({
  result,
  currency,
  canApply,
  isApplying,
  onApply,
}: {
  result: SimulateResponse;
  currency: Currency;
  canApply: boolean;
  isApplying: boolean;
  onApply: () => void;
}) {
  return (
    <section className="space-y-3 rounded-lg border border-border p-4">
      <h3 className="text-sm font-semibold text-text-primary">예상 결과</h3>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-text-secondary">예상 총자산</dt>
        <dd className="text-right text-text-primary">
          {formatMoney(result.projectedTotalValue, currency)}
        </dd>
        <dt className="text-text-secondary">예상 비중 (주식/현금)</dt>
        <dd className="text-right text-text-primary">
          {pct(result.projectedStockRatio)} / {pct(result.projectedCashRatio)}
        </dd>
        <dt className="text-text-secondary">총 매수 비용</dt>
        <dd className="text-right text-success">
          {formatMoney(result.totalBuyCost, currency)}
        </dd>
        <dt className="text-text-secondary">총 매도 대금</dt>
        <dd className="text-right text-danger">
          {formatMoney(result.totalSellProceeds, currency)}
        </dd>
        <dt className="text-text-secondary">잔여 현금</dt>
        <dd className="text-right text-text-primary">
          {formatMoney(result.remainingCash, currency)}
        </dd>
      </dl>

      {result.holdings.length > 0 && (
        <ul className="divide-y divide-border rounded-md border border-border">
          {result.holdings.map((h) => (
            <li
              key={h.holdingId}
              className="flex items-center justify-between px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="font-medium text-text-primary">{getDisplayName(h)}</span>{" "}
                <span className="text-xs text-text-secondary">{h.ticker}</span>
              </span>
              <span className={`font-medium ${ACTION_CLASS[h.action]}`}>
                {ACTION_LABEL[h.action]}
                {h.action !== "HOLD" && <> {Math.abs(h.actionShares)}주</>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {canApply && (
        <Button
          className="w-full"
          disabled={isApplying}
          onClick={onApply}
        >
          {isApplying ? "적용 중…" : "수량 적용"}
        </Button>
      )}
    </section>
  );
}
