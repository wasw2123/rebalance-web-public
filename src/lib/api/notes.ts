import { api } from "@/lib/api/client";
import type {
  HoldingNoteResponse,
  HoldingNoteListResponse,
  CreateHoldingNoteRequest,
  UpdateHoldingNoteRequest,
} from "@/types/api";

export function createHoldingNote(
  portfolioId: string,
  holdingId: number,
  body: CreateHoldingNoteRequest,
): Promise<HoldingNoteResponse> {
  return api.post<HoldingNoteResponse>(
    `/portfolios/${portfolioId}/holdings/${holdingId}/notes`,
    body,
  );
}

export function getAssetNotes(assetId: number): Promise<HoldingNoteListResponse> {
  return api.get<HoldingNoteListResponse>(`/assets/${assetId}/notes`);
}

export function getUserNotes(): Promise<HoldingNoteListResponse> {
  return api.get<HoldingNoteListResponse>(`/users/me/notes`);
}

export function updateHoldingNote(
  noteId: number,
  body: UpdateHoldingNoteRequest,
): Promise<HoldingNoteResponse> {
  return api.patch<HoldingNoteResponse>(`/notes/${noteId}`, body);
}

export function deleteHoldingNote(noteId: number): Promise<void> {
  return api.delete<void>(`/notes/${noteId}`);
}
