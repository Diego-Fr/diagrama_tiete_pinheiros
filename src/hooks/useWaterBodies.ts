import { useQuery } from "@tanstack/react-query";
import { fetchWaterBodies } from "@/api/waterBodies";
import { WATER_BODY_TYPE_NAMES_BY_REGION } from "@/config/waterBodies";
import type { Region } from "@/types/station";

/** GeoJSON dos corpos hídricos/reservatórios da bacia ativa — geometria
 * estática, busca única por região. `enabled: false` quando a bacia não
 * tem camada nenhuma ainda (Tietê, por ora) — nem dispara a query. */
export function useWaterBodies(region: Region) {
  const typeNames = WATER_BODY_TYPE_NAMES_BY_REGION[region];
  return useQuery({
    queryKey: ["waterBodies", region, typeNames],
    queryFn: ({ signal }) => fetchWaterBodies(typeNames, signal),
    staleTime: Infinity,
    gcTime: Infinity,
    enabled: typeNames.length > 0,
  });
}
