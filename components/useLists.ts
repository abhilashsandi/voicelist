'use client';

import { useQuery } from '@tanstack/react-query';
import type { ListsResponse } from '@/lib/api-types';

export function useLists() {
  return useQuery({
    queryKey: ['lists'],
    queryFn: async (): Promise<ListsResponse> => {
      const res = await fetch('/api/lists');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Lists failed (${res.status})`);
      return body;
    },
  });
}
