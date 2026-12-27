import { apiClient } from "@/api/client";
import type { Paginated } from "@/api/types";

import type { Story, StoryPayload } from "./types";

export async function listStories(signal?: AbortSignal): Promise<Story[]> {
  const { data } = await apiClient.get<Paginated<Story>>("/stories/", { params: { page_size: 100 }, signal });
  return data.results;
}

export async function createStory(payload: StoryPayload): Promise<Story> {
  const { data } = await apiClient.post<Story>("/stories/", payload);
  return data;
}

export async function deleteStory(id: number): Promise<void> {
  await apiClient.delete(`/stories/${id}/`);
}

export async function retranslateStory(id: number): Promise<Story> {
  const { data } = await apiClient.post<Story>(`/stories/${id}/translate/`);
  return data;
}
