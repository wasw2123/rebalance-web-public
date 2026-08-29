"use client";

import { useState } from "react";

import type { Currency } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CreatePortfolioForm } from "./create-portfolio-form";

/**
 * 포트폴리오 생성 모달 — 트리거 버튼 + Dialog 안에 CreatePortfolioForm.
 * 생성 성공 시 닫는다(목록 캐시는 useCreatePortfolio가 무효화).
 */
export function CreatePortfolioModal({
  existingCurrencies = [],
  triggerLabel = "포트폴리오 만들기",
}: {
  existingCurrencies?: Currency[];
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>{triggerLabel}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>포트폴리오 만들기</DialogTitle>
        </DialogHeader>
        <CreatePortfolioForm
          existingCurrencies={existingCurrencies}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
