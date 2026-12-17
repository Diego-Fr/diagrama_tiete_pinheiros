import rawStationsTiete from "./stations.raw.json";
import rawStationsRibeira from "./stations_ribeira.raw.json";
import rawStationsParaiba from "./stations_paraiba.raw.json";
import type { RawStation, Region, StationKind, StationPoint } from "@/types/station";

const NULLISH = new Set(["", "NULL", "null", "undefined"]);

function isUsableText(v: unknown): v is string {
  return typeof v === "string" && !NULLISH.has(v.trim()) && v.trim().length > 0;
}

/**
 * Escolhe o texto do prefixo. Alguns registros vêm com `prefix` corrompido
 * (strings tipo "3E-193" viraram o float 3e-193 ao serem coladas sem aspas);
 * nesses casos caímos para `alt_prefix` e, por fim, para o station_id.
 */
function toDisplayPrefix(raw: RawStation): string {
  const { prefix, alt_prefix: alt, station_id } = raw;

  if (isUsableText(prefix)) return prefix.trim();
  if (typeof prefix === "number" && Number.isFinite(prefix) && prefix >= 1) {
    return String(prefix);
  }
  if (isUsableText(alt)) return alt.trim();
  if (typeof alt === "number" && Number.isFinite(alt) && alt >= 1) {
    return String(alt);
  }
  return `#${station_id}`;
}

function toKind(typeId: number): StationKind {
  if (typeId === 1) return "nivel";
  if (typeId === 2) return "chuva";
  return "outro";
}

/** Gap de medição em minutos (base do indicador de atraso); cai para
 * transmission_gap e por fim 10 quando ausente/inválido. */
function toMeasurementGap(raw: RawStation): number {
  const m = Number(raw.measurement_gap);
  if (Number.isFinite(m) && m > 0) return m;
  const t = Number(raw.transmission_gap);
  if (Number.isFinite(t) && t > 0) return t;
  return 10;
}

/** Cada bacia tem seu próprio JSON cru — mesclados aqui, cada posto marcado
 * com a `region` de origem (2026-09-14, feature de múltiplas áreas de
 * interesse). Os ids são únicos entre as duas fontes (conferido: 0
 * colisões) — um `Map` único por id (`stationsById`) continua seguro. */
const RAW_BY_REGION: Record<Region, RawStation[]> = {
  tiete: rawStationsTiete as unknown as RawStation[],
  ribeira: rawStationsRibeira as unknown as RawStation[],
  // Paraíba do Sul (2026-12-07): vazio até o usuário mandar a lista de postos.
  paraiba: rawStationsParaiba as unknown as RawStation[],
};

function toStationPoints(raw: RawStation[], region: Region): StationPoint[] {
  return raw
    .filter(
      (r) =>
        Number.isFinite(r.latitude) &&
        Number.isFinite(r.longitude) &&
        r.latitude !== 0 &&
        r.longitude !== 0,
    )
    .map((r) => ({
      id: r.id,
      stationId: r.station_id,
      name: r.name,
      lat: r.latitude,
      lng: r.longitude,
      prefix: toDisplayPrefix(r),
      kind: toKind(r.station_type_id),
      measurementGap: toMeasurementGap(r),
      region,
      subtype: r.station_subtype,
      jusanteStationId: r.jusante_prefix_id,
      raw: r,
    }));
}

/** Todos os postos de todas as bacias, mesclados — só para lookup global por
 * id (`stationsById`), que é seguro entre regiões (ids não colidem). Telas
 * que listam "todos os postos" (mapa, diagrama, refresh bar) NÃO devem usar
 * isso direto — usar `REGION_STATIONS[region]`/`REGION_FLUVIOMETRIC_IDS[region]`. */
export const stations: StationPoint[] = (
  Object.keys(RAW_BY_REGION) as Region[]
).flatMap((region) => toStationPoints(RAW_BY_REGION[region], region));

export const stationsById = new Map(stations.map((s) => [s.id, s]));

/** Estações fluviométricas (station_type_id === 1) de cada bacia — as
 * únicas exibidas no mapa/diagrama por ora. Arrays estáveis (computados uma
 * vez no load do módulo) — seguros como dependência de `useMemo`/queryKey. */
/** Postos que são a JUSANTE de uma UHE (`jusante_prefix_id` de algum
 * reservatório). No Ribeira eles nem estão no raw JSON (vêm do
 * `station_aux.raw.txt`); no Paraíba do Sul (2026-12-07) o usuário colocou
 * o "Paraibuna (UHE Jusante)" direto na lista. Em todo caso o dado entra na
 * caixa do reservatório, então o posto não ganha caixa própria. */
const JUSANTE_ONLY_IDS = new Set(
  stations.map((s) => s.jusanteStationId).filter((id): id is number => id != null),
);

function regionLevelStations(region: Region): StationPoint[] {
  return stations.filter(
    (s) => s.region === region && s.kind === "nivel" && !JUSANTE_ONLY_IDS.has(s.id),
  );
}

export const REGION_STATIONS: Record<Region, StationPoint[]> = {
  tiete: regionLevelStations("tiete"),
  ribeira: regionLevelStations("ribeira"),
  paraiba: regionLevelStations("paraiba"),
};

/** Ids das fluviométricas de cada bacia; referência estável para usar como
 * queryKey (`useMeasurements`/`useParameters`). */
export const REGION_STATION_IDS: Record<Region, number[]> = {
  tiete: REGION_STATIONS.tiete.map((s) => s.id),
  ribeira: REGION_STATIONS.ribeira.map((s) => s.id),
  paraiba: REGION_STATIONS.paraiba.map((s) => s.id),
};

/** Ids dos postos de JUSANTE das UHEs (2026-09-15, Ribeira de Iguape) —
 * `StationPoint.jusanteStationId` de quem tem (5 dos 8 `"reservatorio"`,
 * as outras 3 UHEs não têm jusante monitorada ainda). Esses ids NÃO são
 * postos próprios (não estão em `REGION_STATIONS`, não aparecem sozinhos
 * no mapa/diagrama) — só entram numa busca extra de medições
 * (`useMeasurements`) pra alimentar a 4ª linha da caixa de reservatório
 * (`ReservoirStationNode`). Referência estável (computada 1x no load do
 * módulo) — igual `REGION_STATION_IDS`, precisa ser assim pra não recriar
 * a queryKey do React Query a cada render (ver nota extensa em
 * `useMeasurements`/achado de bug de cache desse mesmo motivo). Vazio no
 * Tietê (não tem esse conceito). */
export const REGION_JUSANTE_IDS: Record<Region, number[]> = {
  tiete: [],
  ribeira: REGION_STATIONS.ribeira
    .map((s) => s.jusanteStationId)
    .filter((id): id is number => id != null),
  paraiba: REGION_STATIONS.paraiba
    .map((s) => s.jusanteStationId)
    .filter((id): id is number => id != null),
};
