"use client";

import { useState } from "react";

import type { Currency, HoldingBrief } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SimulateForm } from "./simulate-form";

/**
 * 추가 불입 시뮬레이션 모달 — 트리거 버튼 + Dialog 안에 SimulateForm.
 * 결과 미리보기는 폼 내부 상태라 모달을 닫기 전까지 유지된다.
 */
export function SimulateModal({
  portfolioId,
  currency,
  holdings,
}: {
  portfolioId: string;
  currency: Currency;
  holdings?: HoldingBrief[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        추가 불입 시뮬레이션
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl p-6">
        <DialogHeader>
          <DialogTitle>추가 불입 시뮬레이션</DialogTitle>
        </DialogHeader>
        <SimulateForm
          portfolioId={portfolioId}
          currency={currency}
          holdings={holdings}
          onApplied={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
