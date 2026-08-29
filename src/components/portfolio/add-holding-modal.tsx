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
import { AddHoldingForm } from "./add-holding-form";

/** 종목 추가 모달 — 트리거 + Dialog 안에 AddHoldingForm. 추가 성공 시 닫는다. */
export function AddHoldingModal({
  portfolioId,
  currency,
  weightMode,
}: {
  portfolioId: string;
  currency: Currency;
  weightMode?: "relative" | "absolute";
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>종목 추가</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>종목 추가</DialogTitle>
        </DialogHeader>
        <AddHoldingForm
          portfolioId={portfolioId}
          currency={currency}
          weightMode={weightMode}
          onAdded={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
