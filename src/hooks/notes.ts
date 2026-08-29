"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import * as notesApi from "@/lib/api/notes";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "./queryKeys";
import type { CreateHoldingNoteRequest, UpdateHoldingNoteRequest } from "@/types/api";

export function useAssetNotes(assetId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.holdingNotes.byAsset(assetId),
    queryFn: () => notesApi.getAssetNotes(assetId),
    select: (data) => data.items,
    enabled: enabled && assetId > 0,
  });
}

export function useUserNotes() {
  return useQuery({
    queryKey: queryKeys.holdingNotes.user(),
    queryFn: notesApi.getUserNotes,
    select: (data) => data.items,
  });
}

export function useCreateHoldingNote(
  portfolioId: string,
  holdingId: number,
  assetId: number,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateHoldingNoteRequest) =>
      notesApi.createHoldingNote(portfolioId, holdingId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.byAsset(assetId) });
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.user() });
      toast.success("노트가 추가되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateHoldingNote(assetId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      noteId,
      body,
    }: {
      noteId: number;
      body: UpdateHoldingNoteRequest;
    }) => notesApi.updateHoldingNote(noteId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.byAsset(assetId) });
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.user() });
      toast.success("노트가 수정되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteHoldingNote(assetId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: number) => notesApi.deleteHoldingNote(noteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.byAsset(assetId) });
      qc.invalidateQueries({ queryKey: queryKeys.holdingNotes.user() });
      toast.success("노트가 삭제되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
