"use client";

import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";

import { useUserNotes } from "@/hooks/notes";
import { Input } from "@/components/ui/input";
import { OUTCOME_LABELS, OUTCOME_CLASS, formatNotePrice } from "./holding-note-modal";
import type { HoldingNoteResponse } from "@/types/api";

type Preset = "1w" | "1m" | "3m" | "all";

const PRESET_LABELS: Record<Preset, string> = {
  "1w": "1주",
  "1m": "1개월",
  "3m": "3개월",
  all: "전체",
};

function toDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getPresetFrom(preset: Preset): string {
  if (preset === "all") return "";
  const d = new Date();
  if (preset === "1w") d.setDate(d.getDate() - 7);
  else if (preset === "1m") d.setMonth(d.getMonth() - 1);
  else if (preset === "3m") d.setMonth(d.getMonth() - 3);
  return toDateString(d);
}

function defaultFrom(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return toDateString(d);
}

export function RecentNotesCard({
  onNoteClick,
}: {
  onNoteClick?: (note: HoldingNoteResponse) => void;
}) {
  const { data: notes, isLoading } = useUserNotes();
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(() => toDateString(new Date()));
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!notes) return [];
    const startDate = from ? new Date(from + "T00:00:00") : null;
    const endDate = to ? new Date(to + "T23:59:59") : null;
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const created = new Date(n.createdAt);
      if (startDate && created < startDate) return false;
      if (endDate && created > endDate) return false;
      if (q && !n.assetName.toLowerCase().includes(q) && !n.ticker.toLowerCase().includes(q) && !n.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [notes, from, to, search]);

  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-text-secondary" />
          <h2 className="text-lg font-semibold text-text-primary">노트</h2>
        </div>

        <div className="mt-2 flex gap-1">
          {(Object.keys(PRESET_LABELS) as Preset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setFrom(getPresetFrom(p));
                setTo(p === "all" ? "" : toDateString(new Date()));
              }}
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                from === getPresetFrom(p) && (p === "all" ? to === "" : to === toDateString(new Date()))
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-text-secondary hover:bg-muted/80"
              }`}
            >
              {PRESET_LABELS[p]}
            </button>
          ))}
        </div>

        <div className="mt-1.5 flex items-center gap-1">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-7 min-w-0 flex-1 rounded-md border border-input bg-transparent px-1.5 text-xs text-text-primary"
          />
          <span className="shrink-0 text-xs text-text-secondary">~</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-7 min-w-0 flex-1 rounded-md border border-input bg-transparent px-1.5 text-xs text-text-primary"
          />
        </div>

        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="종목명, 티커, 내용 검색"
            className="h-8 pl-8 text-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="px-4 py-6 text-center text-sm text-text-secondary">
          불러오는 중…
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-4 py-6 text-center text-sm text-text-secondary">
          {search ? "검색 결과가 없습니다." : "작성된 노트가 없습니다."}
        </div>
      ) : (
        <ul className="max-h-60 divide-y divide-border/60 overflow-y-auto">
          {filtered.map((note) => (
            <li
              key={note.id}
              onClick={() => onNoteClick?.(note)}
              className="flex cursor-pointer flex-col gap-1 px-4 py-3 transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-base font-medium text-text-primary">
                  {note.assetName}
                  <span className="ml-1.5 text-sm font-normal text-text-secondary">
                    {note.ticker}
                  </span>
                </span>
                {note.outcome && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${OUTCOME_CLASS[note.outcome]}`}
                  >
                    {OUTCOME_LABELS[note.outcome]}
                  </span>
                )}
              </div>
              <p className="line-clamp-2 text-sm text-text-secondary">
                {note.content}
              </p>
              {(note.entryPrice || note.targetPrice) && (
                <div className="flex gap-3 text-xs text-text-secondary">
                  {note.entryPrice && <span>매수가 {formatNotePrice(note.entryPrice)}</span>}
                  {note.targetPrice && <span>목표가 {formatNotePrice(note.targetPrice)}</span>}
                </div>
              )}
              <span className="text-xs text-text-secondary">
                {new Date(note.createdAt).toLocaleDateString("ko-KR", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
