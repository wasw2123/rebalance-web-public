"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getDisplayName } from "@/lib/format";
import { useAssetSearch } from "@/hooks/assets";
import { useAddHolding } from "@/hooks/portfolios";
import { lookupAsset } from "@/lib/api/assets";
import {
  addHoldingSchema,
  WEIGHT_MIN,
  WEIGHT_MAX,
} from "@/lib/validations/portfolio";
import { getErrorMessage } from "@/lib/errors";
import type { AssetBrief, Currency } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { WeightPicker } from "./weight-picker";

const holdingFieldsSchema = addHoldingSchema.omit({ assetId: true });
type HoldingFieldsInput = z.input<typeof holdingFieldsSchema>;
type HoldingFieldsValues = z.output<typeof holdingFieldsSchema>;

/**
 * 종목 검색 → 선택 → 수량/가중치/장기보유 입력 → 추가.
 * 검색 결과가 없으면 티커 직접 조회(lookup)로 자동 등록을 시도한다.
 */
export function AddHoldingForm({
  portfolioId,
  currency,
  weightMode = "relative",
  onAdded,
}: {
  portfolioId: string;
  currency: Currency;
  weightMode?: "relative" | "absolute";
  onAdded?: () => void;
}) {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const { data, isFetching } = useAssetSearch(debouncedQ, currency);
  const [selected, setSelected] = useState<AssetBrief | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const add = useAddHolding(portfolioId);

  const results = data?.items ?? [];

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<HoldingFieldsInput, unknown, HoldingFieldsValues>({
    resolver: zodResolver(holdingFieldsSchema),
    defaultValues: { quantity: 1, weight: 1, isLongTerm: false },
  });

  const handleLookup = async () => {
    setError(null);
    setLooking(true);
    try {
      const asset = await lookupAsset({ ticker: q.trim() });
      setSelected(asset);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLooking(false);
    }
  };

  const onSubmit = async (values: HoldingFieldsValues) => {
    if (!selected) return;
    setError(null);
    try {
      const payload: Record<string, unknown> = { assetId: selected.id, ...values };
      if (weightMode === "absolute") {
        payload.weight = 1;
        payload.absTargetPct = values.absTargetPct ?? 0;
      } else {
        payload.weight = values.weight;
        payload.absTargetPct = undefined;
      }
      
      await add.mutateAsync(payload as unknown as Parameters<typeof add.mutateAsync>[0]);
      onAdded?.();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(getErrorMessage(err) || (errorObj.response?.data?.message ?? "종목 추가 실패"));
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {!selected ? (
        <div className="space-y-2">
          <Label htmlFor="assetSearch">종목 검색</Label>
          <Input
            id="assetSearch"
            value={q}
            onChange={(e) => { setQ(e.target.value); if (error) setError(null); }}
            placeholder="종목명 또는 티커"
            autoFocus
          />
          {isFetching && (
            <p className="text-xs text-muted-foreground">검색 중…</p>
          )}
          {results.length > 0 && (
            <ul className="max-h-56 divide-y divide-border overflow-auto rounded-lg border border-border">
              {results.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => { setSelected(a); setError(null); }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-medium text-text-primary">
                        {getDisplayName(a)}
                      </span>
                      <span className="text-sm text-text-secondary">
                        {a.ticker} · {a.market}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {q.trim().length > 0 && !isFetching && (
            <div className="mt-2">
              {results.length === 0 && (
                <p className="mb-2 text-sm text-text-secondary">검색 결과가 없습니다.</p>
              )}
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={looking}
                onClick={handleLookup}
              >
                {looking ? "조회 중…" : `'${q.trim().toUpperCase()}' 티커로 직접 조회`}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
            <span>
              <span className="font-medium text-text-primary">
                {selected.nameKo}
              </span>{" "}
              <span className="text-text-secondary">{selected.ticker}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => { setSelected(null); setError(null); }}
            >
              변경
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quantity">수량</Label>
            <Input
              id="quantity"
              type="number"
              inputMode="numeric"
              min={0}
              aria-invalid={errors.quantity ? true : undefined}
              {...register("quantity")}
            />
            {errors.quantity && (
              <p aria-live="polite" className="text-xs text-destructive">
                {errors.quantity.message}
              </p>
            )}
          </div>

          {weightMode === "relative" ? (
            <div className="space-y-1.5">
              <Label htmlFor="weight">상대 비중 ({WEIGHT_MIN}~{WEIGHT_MAX})</Label>
              <Controller
                control={control}
                name="weight"
                render={({ field }) => (
                  <div className="flex flex-col gap-1">
                    <WeightPicker
                      id="weight"
                      value={Number(field.value)}
                      onChange={field.onChange}
                    />
                    {Number(field.value) === 0 && (
                      <p className="text-xs text-text-secondary mt-1">
                        ℹ️ 목표 비중 없음 (추적 / 전량 매도)
                      </p>
                    )}
                  </div>
                )}
              />
              {errors.weight && (
                <p aria-live="polite" className="text-xs text-destructive">
                  {errors.weight.message}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="absTargetPct">목표 절대 비중 (%)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="absTargetPct"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="any"
                  aria-invalid={errors.absTargetPct ? true : undefined}
                  {...register("absTargetPct")}
                  className="w-24 text-right"
                />
                <span className="text-sm text-text-secondary">%</span>
              </div>
              {errors.absTargetPct && (
                <p aria-live="polite" className="text-xs text-destructive">
                  {errors.absTargetPct.message}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Checkbox id="isLongTerm" {...register("isLongTerm")} />
            <Label htmlFor="isLongTerm" className="font-normal">
              장기보유 (리밸런싱 계산 제외)
            </Label>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "추가 중…" : "추가"}
          </Button>
        </form>
      )}
    </div>
  );
}
