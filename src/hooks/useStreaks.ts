"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { SeasonSelection } from "@/lib/seasons";
import type { StreaksData, Perspective } from "@/types/killer";

const EMPTY: StreaksData = {
  global: { longestWin: 0, longestLoss: 0 },
  perKiller: {},
};

async function fetchStreaks(perspective: Perspective, season: SeasonSelection): Promise<StreaksData> {
  const res = await fetch(`/api/stats/streaks?season=${season}&perspective=${perspective}`);
  if (!res.ok) throw new Error(`Streaks request failed: ${res.status}`);
  return (await res.json()) as StreaksData;
}

export function useStreaks(
  perspective: Perspective = "survivor",
  season: SeasonSelection = "all"
) {
  const query = useQuery({
    queryKey: queryKeys.streaks(perspective, season),
    queryFn: () => fetchStreaks(perspective, season),
  });

  return {
    streaks: query.data ?? EMPTY,
    loading: query.isLoading,
  };
}
