import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createStory, deleteStory, listStories, retranslateStory } from "./api";
import type { StoryPayload } from "./types";

export const storyKeys = { all: ["stories"] as const };

/** The reader's own stories; a visitor has none, so nothing is asked. */
export function useMyStories(enabled: boolean) {
  return useQuery({ queryKey: storyKeys.all, queryFn: ({ signal }) => listStories(signal), enabled });
}

export function useCreateStory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StoryPayload) => createStory(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storyKeys.all }),
  });
}

export function useDeleteStory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteStory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storyKeys.all }),
  });
}

export function useRetranslateStory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => retranslateStory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storyKeys.all }),
  });
}
