import { request } from "./http";
import type { CampusEvent, EventInput, EventQuery, Page } from "../types";

function toSearchParams(query: EventQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const eventsApi = {
  list: (query: EventQuery = {}) => request<Page<CampusEvent>>(`/events${toSearchParams(query)}`),
  get: (id: number) => request<CampusEvent>(`/events/${id}`),
  create: (input: EventInput) =>
    request<CampusEvent>("/events", { method: "POST", body: JSON.stringify(input) }),
  // multipart/form-data with one field, "image", as FileInterceptor('image') expects
  // TODO E2: POST the file as multipart/form-data in a field called "image" (FormData).
  // Then fix request() in http.ts: it must not send "Content-Type: application/json" with FormData.
  uploadImage: (_id: number, _file: File): Promise<CampusEvent> => {
    throw new Error("Not implemented yet");
  },
};
