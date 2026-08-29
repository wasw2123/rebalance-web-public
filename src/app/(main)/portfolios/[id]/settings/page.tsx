"use client";

import { use, useState, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { usePortfolio, useUpdatePortfolio } from "@/hooks/portfolios";
import { Skeleton } from "@/components/ui/skeleton";
import { PortfolioSettingsPage } from "@/components/portfolio/portfolio-settings-page";

function readSavedMode(id: string): "relative" | "absolute" | null {
  if (typeof window === "undefined") return null;
  const saved = localStorage.getItem(`portfolio-allocation-mode-${id}`);
  if (saved === "relative" || saved === "absolute") return saved;
  return null;
}

export default function SettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: portfolio, isLoading } = usePortfolio(id);
  const updatePortfolio = useUpdatePortfolio(id);

  const [override, setOverride] = useState<"relative" | "absolute" | null>(null);

  const weightMode = useMemo<"relative" | "absolute">(() => {
    if (override) return override;
    const saved = readSavedMode(id);
    if (saved) return saved;
    return portfolio?.weightMode ?? "relative";
  }, [override, id, portfolio?.weightMode]);

  const handleModeChange = (nextMode: "relative" | "absolute") => {
    setOverride(nextMode);
    if (typeof window !== "undefined") {
      localStorage.setItem(`portfolio-allocation-mode-${id}`, nextMode);
    }
    updatePortfolio.mutate({ weightMode: nextMode });
  };

  if (isLoading || !portfolio) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
        <Skeleton className="mb-6 h-8 w-32 rounded" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-2">
        <Link
          href={`/portfolios/${id}`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          aria-label="돌아가기"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="text-lg font-semibold text-text-primary">설정</h1>
      </div>

      <PortfolioSettingsPage
        portfolio={portfolio}
        weightMode={weightMode}
        onModeChange={handleModeChange}
      />
    </main>
  );
}
