"use client";

import { useState } from "react";
import { Pencil, Check, X } from "lucide-react";

import { useUpdatePortfolio } from "@/hooks/portfolios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * 포트폴리오 이름 — 평소엔 제목으로 보여주고, 연필 버튼을 누르면 인라인 편집 모드.
 * Enter/확인으로 저장(useUpdatePortfolio), Escape/취소로 되돌린다. 빈 값·동일 값은 저장하지 않는다.
 */
export function PortfolioNameEditor({
  portfolioId,
  name,
}: {
  portfolioId: string;
  name: string;
}) {
  const update = useUpdatePortfolio(portfolioId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  const startEdit = () => {
    setDraft(name);
    setEditing(true);
  };
  const confirm = () => {
    const v = draft.trim();
    if (v && v !== name) update.mutate({ name: v });
    setEditing(false);
  };
  const cancel = () => {
    setDraft(name);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") confirm();
            if (e.key === "Escape") cancel();
          }}
          aria-label="포트폴리오 이름"
          className="max-w-xs text-lg font-semibold"
        />
        <Button size="sm" onClick={confirm} aria-label="이름 저장">
          <Check className="size-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={cancel}
          aria-label="이름 수정 취소"
        >
          <X className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <h2 className="text-lg font-semibold text-text-primary">{name}</h2>
      <button
        type="button"
        onClick={startEdit}
        aria-label="이름 수정"
        className="text-text-secondary hover:text-text-primary"
      >
        <Pencil className="size-4" />
      </button>
    </div>
  );
}
