"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  createPortfolioBasicSchema,
  type CreatePortfolioBasicInput,
  type CreatePortfolioBasicValues,
  STOCK_RATIO_DEFAULT,
  DEVIATION_THRESHOLD_DEFAULT,
} from "@/lib/validations/portfolio";
import { useCreatePortfolio } from "@/hooks/portfolios";
import { getErrorMessage } from "@/lib/errors";
import type { Currency } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const ALL_CURRENCIES: Currency[] = ["KRW", "USD"];

/**
 * 포트폴리오 생성 폼 — 이름·통화만 받아 빠르게 생성한다.
 * 비중·현금·임계치는 기본값으로 만들고 상세에서 즉시 조정할 수 있다.
 * 통화별 1개 제약: 이미 있는 통화는 선택지에서 제외, 둘 다면 안내만.
 */
export function CreatePortfolioForm({
  existingCurrencies = [],
  onCreated,
}: {
  existingCurrencies?: Currency[];
  onCreated?: () => void;
}) {
  const available = ALL_CURRENCIES.filter(
    (c) => !existingCurrencies.includes(c),
  );
  const create = useCreatePortfolio();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreatePortfolioBasicInput, unknown, CreatePortfolioBasicValues>({
    resolver: zodResolver(createPortfolioBasicSchema),
    defaultValues: { name: "", currency: available[0] ?? "KRW" },
  });

  if (available.length === 0) {
    return (
      <p role="status" className="text-sm text-text-secondary">
        KRW·USD 포트폴리오가 모두 있습니다. 통화별로 하나씩만 만들 수 있어요.
      </p>
    );
  }

  const onSubmit = async (values: CreatePortfolioBasicValues) => {
    try {
      await create.mutateAsync({
        name: values.name,
        currency: values.currency,
        stockRatio: STOCK_RATIO_DEFAULT,
        cashBalance: 0,
        deviationThreshold: DEVIATION_THRESHOLD_DEFAULT,
      });
      onCreated?.();
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="name">이름</Label>
        <Input
          id="name"
          autoFocus
          placeholder="예: 내 한국주식"
          aria-invalid={errors.name ? true : undefined}
          {...register("name")}
        />
        {errors.name && (
          <p aria-live="polite" className="text-xs text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="currency">통화</Label>
        <Select id="currency" {...register("currency")}>
          {available.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">
        주식 목표 비중·현금·임계치는 생성 후 상세 화면에서 바로 조정할 수
        있습니다.
      </p>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "만드는 중…" : "만들기"}
      </Button>
    </form>
  );
}
