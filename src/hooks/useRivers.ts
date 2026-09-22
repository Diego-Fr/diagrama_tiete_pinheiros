import { useQuery } from "@tanstack/react-query";
import { fetchRivers } from "@/api/rivers";
import { RIVER_TYPE_NAMES_BY_REGION } from "@/config/rivers";
import type { Region } from "@/types/station";

/** GeoJSON dos rios principais da bacia ativa — geometria estática, busca
 * única por região (2026-09-18: cada bacia tem sua própria camada WFS,
 * ver `RIVER_TYPE_NAMES_BY_REGION`). `queryKey` inclui a região — trocar
 * de bacia busca a camada certa, sem misturar cache. */
export function useRivers(region: Region) {
  const typeNames = RIVER_TYPE_NAMES_BY_REGION[region];
  return useQuery({
    queryKey: ["rivers", region, typeNames],
    queryFn: ({ signal }) => fetchRivers(typeNames, signal),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
