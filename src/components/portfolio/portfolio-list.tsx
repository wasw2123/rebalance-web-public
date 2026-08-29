"use client";

import Link from "next/link";

import { usePortfolios } from "@/hooks/portfolios";
import { formatMoney } from "@/lib/format";
import { getErrorMessage } from "@/lib/errors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CreatePortfolioModal } from "./create-portfolio-modal";

/** 목록 로딩 시 카드 그리드 윤곽을 모사한다(레이아웃 시프트 최소화). */
function PortfolioListSkeleton() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-28" />
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <li key={i}>
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-12" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-36" />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}

/**
 * 포트폴리오 목록 — usePortfolios로 조회.
 * 통화별 1개 제약 안내를 위해 이미 생성된 통화를 생성 모달에 전달한다.
 */
export function PortfolioList() {
  const { data, isLoading, isError, error } = usePortfolios();

  if (isLoading) {
    return <PortfolioListSkeleton />;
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

  const portfolios = data ?? [];
  const existingCurrencies = portfolios.map((p) => p.currency);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">포트폴리오</h1>
        <CreatePortfolioModal existingCurrencies={existingCurrencies} />
      </div>

      {portfolios.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-4 text-center">
          <p className="text-text-secondary">
            아직 포트폴리오가 없습니다. 통화(KRW/USD)별로 하나씩 만들 수 있어요.
          </p>
          <CreatePortfolioModal
            existingCurrencies={existingCurrencies}
            triggerLabel="첫 포트폴리오 만들기"
          />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {portfolios.map((p) => (
            <li key={p.id}>
              <Link href={`/portfolios/${p.id}`} className="block">
                <Card className="transition-colors hover:border-ring">
                  <CardHeader className="flex-row items-center justify-between">
                    <CardTitle>{p.name}</CardTitle>
                    <span className="rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                      {p.currency}
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-1 text-sm text-text-secondary">
                    <p>
                      목표 비중{" "}
                      <span className="text-text-primary ml-2">
                        {Number(p.stockRatio)}% <span className="text-text-secondary mx-0.5">:</span> {Number((100 - Number(p.stockRatio)).toFixed(2))}%
                      </span>
                    </p>
                    <p>
                      보유 종목{" "}
                      <span className="text-text-primary">
                        {p.holdingsCount}개
                      </span>
                    </p>
                    <p>
                      총 평가액{" "}
                      <span className="text-text-primary">
                        {formatMoney(p.totalValue, p.currency)}
                      </span>
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
