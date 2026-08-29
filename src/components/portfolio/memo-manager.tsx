"use client";

import { useState } from "react";
import { Pencil, Trash2, Plus, Calendar, Save, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useMemos, useCreateMemo, useUpdateMemo, useDeleteMemo } from "@/hooks/portfolios";
import type { PortfolioHistoryMemoResponse } from "@/types/api";

export function MemoManager({ portfolioId }: { portfolioId: string }) {
  const [open, setOpen] = useState(false);
  const { data: memos } = useMemos(portfolioId);
  const createMemo = useCreateMemo(portfolioId);
  const updateMemo = useUpdateMemo(portfolioId);
  const deleteMemo = useDeleteMemo(portfolioId);

  // 새 메모 폼
  const [newDate, setNewDate] = useState(() => {
    const today = new Date();
    // YYYY-MM-DD format (KST 고려를 위해 단순 Date 메서드 또는 라이브러리 대신 로컬 타임 기준 직접 포맷팅)
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });
  const [newContent, setNewContent] = useState("");

  // 수정 폼
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  const handleCreate = async () => {
    if (!newDate || !newContent.trim()) return;
    await createMemo.mutateAsync({ memoDate: newDate, content: newContent.trim() });
    setNewContent("");
  };

  const startEdit = (m: PortfolioHistoryMemoResponse) => {
    setEditingId(m.id);
    setEditContent(m.content);
  };

  const handleUpdate = async (id: number) => {
    if (!editContent.trim()) return;
    await updateMemo.mutateAsync({ memoId: id, body: { content: editContent.trim() } });
    setEditingId(null);
    setEditContent("");
  };

  const handleDelete = async (id: number) => {
    if (confirm("메모를 삭제하시겠습니까?")) {
      await deleteMemo.mutateAsync(id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Pencil className="mr-1 h-3.5 w-3.5" />
        메모 관리
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>메모 관리</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-4">
          {/* 메모 추가 폼 */}
          <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-text-secondary" />
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-8 w-32 px-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Input
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="메모 내용을 입력하세요"
                className="h-8 flex-1 px-2 text-sm"
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <Button size="sm" onClick={handleCreate} disabled={!newContent.trim() || createMemo.isPending}>
                <Plus className="mr-1 h-4 w-4" />
                추가
              </Button>
            </div>
          </div>

          {/* 메모 목록 */}
          <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1">
            {memos && memos.length > 0 ? (
              // 최신순 정렬
              [...memos]
                .sort((a, b) => new Date(b.memoDate).getTime() - new Date(a.memoDate).getTime() || b.id - a.id)
                .map((m) => (
                  <div key={m.id} className="flex flex-col gap-1 rounded-md border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-text-primary">{m.memoDate}</span>
                      <div className="flex items-center gap-1">
                        {editingId === m.id ? (
                          <>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleUpdate(m.id)}>
                              <Save className="h-4 w-4 text-primary" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingId(null)}>
                              <X className="h-4 w-4 text-text-secondary" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => startEdit(m)}>
                              <Pencil className="h-3.5 w-3.5 text-text-secondary" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 hover:text-destructive" onClick={() => handleDelete(m.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    {editingId === m.id ? (
                      <Input
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="mt-1 h-7 px-2 text-sm"
                        onKeyDown={(e) => e.key === "Enter" && handleUpdate(m.id)}
                        autoFocus
                      />
                    ) : (
                      <div className="mt-1 text-text-secondary">{m.content}</div>
                    )}
                  </div>
                ))
            ) : (
              <div className="py-8 text-center text-sm text-text-secondary">
                등록된 메모가 없습니다.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
