"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export function useApiQuery<T>(key: string[], path: string) {
  return useQuery({
    queryKey: key,
    queryFn: () => apiFetch<T>(path),
  });
}

export function useApiMutation<TBody, TResult>(options: {
  path: string;
  method?: "POST" | "PATCH" | "DELETE";
  invalidateKeys?: string[][];
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: TBody) =>
      apiFetch<TResult>(options.path, {
        method: options.method ?? "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: async () => {
      if (options.invalidateKeys?.length) {
        await Promise.all(
          options.invalidateKeys.map((key) => queryClient.invalidateQueries({ queryKey: key })),
        );
      }
    },
  });
}
