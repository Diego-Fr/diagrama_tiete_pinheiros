import { GeoJSON, Marker, Pane } from "react-leaflet";
import L, { type PathOptions } from "leaflet";
import type { Feature, Position } from "geojson";
import { RIVER_FLOW_DIRECTIONS, type FlowDirection } from "@/config/rivers";
import { useRivers } from "@/hooks/useRivers";
import type { Region } from "@/types/station";

const BASE_STYLE: PathOptions = {
  color: "#1e5fbf",
  weight: 4,
  opacity: 0.85,
  lineCap: "round",
  lineJoin: "round",
};

/** Maior sub-linha da geometria (LineString ou MultiLineString). */
function longestLine(geometry: Feature["geometry"]): Position[] {
  if (geometry.type === "LineString") return geometry.coordinates;
  if (geometry.type === "MultiLineString") {
    return geometry.coordinates.reduce(
      (longest, seg) => (seg.length > longest.length ? seg : longest),
      [] as Position[],
    );
  }
  return [];
}

function rawRiverName(feature: Feature): string {
  const p = (feature.properties ?? {}) as Record<string, unknown>;
  return String(p.NomeTrecho ?? p.nome ?? "Rio");
}

/** Normaliza variações do nome pro RÓTULO exibido (2026-09-19, pedido do
 * usuário: o WFS `rio_ribeira_iguape` vem com o trecho às vezes
 * "Rio Ribeira", às vezes "Rio Ribeira do Iguape" — aqui os dois viram
 * "Rio Ribeira de Iguape", nome já usado em todo o resto do app (região,
 * título do diagrama etc.). Resolvido no CLIENTE, não na camada de
 * origem do DAEE — decisão consciente: isso aqui é só normalização de
 * EXIBIÇÃO dentro deste app, não correção do dado geográfico oficial
 * (que outros sistemas também consomem); editar a fonte fica por conta
 * do usuário, se/quando ele quiser. `rawRiverName` (usado pra casar a
 * direção da vazão, `desiredDirection`) continua sem essa normalização —
 * o regex de lá (`/ribeira/i`) já pega as duas variações sem precisar. */
function displayRiverName(feature: Feature): string {
  const raw = rawRiverName(feature).trim();
  return /^rio ribeira(\s+d[oe]\s+iguape)?$/i.test(raw) ? "Rio Ribeira de Iguape" : raw;
}

function escapeHtml(value: string): string {
  return value.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

function desiredDirection(name: string): FlowDirection | null {
  return RIVER_FLOW_DIRECTIONS.find((r) => r.match.test(name))?.direction ?? null;
}

/**
 * A vazão real (ex.: "Pinheiros corre pra cima") pode ir a favor ou contra a
 * ordem dos vértices do GeoJSON — varia por rio e por trecho. Resolve
 * comparando o sentido desejado com o vetor 1º→último vértice do trecho.
 */
function isReversed(feature: Feature): boolean {
  const direction = desiredDirection(rawRiverName(feature));
  if (!direction) return false;

  const coords = longestLine(feature.geometry);
  if (coords.length < 2) return false;
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  const dx = last[0]! - first[0]!; // > 0 → ordem dos vértices vai p/ leste
  const dy = last[1]! - first[1]!; // > 0 → ordem dos vértices vai p/ norte

  switch (direction) {
    case "up":
      return dy < 0;
    case "down":
      return dy > 0;
    case "right":
      return dx < 0;
    case "left":
      return dx > 0;
  }
}

/** Faixa clara tracejada por cima da base — a animação CSS a faz "correr". */
function flowStyle(feature?: Feature): PathOptions {
  return {
    color: "#8fc4ff",
    weight: 4,
    opacity: 0.95,
    lineCap: "butt",
    dashArray: "10 14",
    className:
      feature && isReversed(feature)
        ? "river-flow river-flow--rev"
        : "river-flow",
  };
}

/** Ponto ~no meio do maior segmento — âncora do rótulo. */
function labelAnchor(feature: Feature): [number, number] | null {
  const coords = longestLine(feature.geometry);
  if (coords.length < 2) return null;
  // ~70% ao longo do traçado: costuma cair num trecho mais livre de caixas
  const at = coords[Math.floor(coords.length * 0.7)]!;
  return [at[1]!, at[0]!];
}

interface RiversLayerProps {
  /** Área de interesse ativa — decide qual camada WFS buscar (2026-09-18,
   * `RIVER_TYPE_NAMES_BY_REGION`: cada bacia tem a sua). */
  region: Region;
  /** Liga/desliga a faixa animada do sentido da vazão. */
  flowAnimation: boolean;
}

/**
 * Rios principais (GeoJSON do WFS do DAEE, camada por bacia — ver
 * `RIVER_TYPE_NAMES_BY_REGION`) numa pane própria (z-index 350), abaixo das
 * linhas-guia e das caixas. Traço base + faixa animada (sentido da vazão,
 * por rio) + um rótulo por FEATURE (trecho) do GeoJSON — sem dedup por nome
 * (2026-09-16, pedido do usuário: "retire [a regra de dedup], cada vez que
 * um rio aparecer mesmo que seja label igual, pode exibir"; antes só o
 * trecho mais longo de cada `NomeTrecho` ganhava rótulo, via
 * `pickLabelFeatures` — removida). Um rio fatiado em vários trechos agora
 * mostra o nome repetido em cada um.
 *
 * **`key` com `region` nos 2 `<GeoJSON>`** (2026-09-18) — react-leaflet
 * não reaplica o layer Leaflet quando só a prop `data` muda (limitação
 * conhecida da lib); antes disso não importava (`MapView` só montava esse
 * componente pro Tietê, então trocar de bacia desmontava/remontava tudo
 * de qualquer forma). Agora que as duas bacias usam essa mesma camada e
 * `MapView` NÃO desmonta ao trocar de bacia (só troca `region`/props,
 * mesmo padrão já visto no `FlowView`), sem a `key` mudar a geometria
 * antiga (Tietê) continuaria desenhada por cima da nova (Ribeira) ou
 * vice-versa.
 */
export default function RiversLayer({ region, flowAnimation }: RiversLayerProps) {
  const { data } = useRivers(region);
  if (!data || data.features.length === 0) return null;

  return (
    <Pane name="rivers" style={{ zIndex: 350 }}>
      <GeoJSON
        key={`river-base-${region}`}
        data={data}
        interactive={false}
        style={() => BASE_STYLE}
      />
      {flowAnimation && (
        <GeoJSON
          key={`river-flow-${region}`}
          data={data}
          interactive={false}
          style={flowStyle}
        />
      )}
      {data.features.map((feature, i) => {
        const anchor = labelAnchor(feature);
        if (!anchor) return null;
        return (
          <Marker
            key={`river-label-${region}-${feature.id ?? i}`}
            position={anchor}
            interactive={false}
            icon={L.divIcon({
              className: "river-label",
              html: escapeHtml(displayRiverName(feature)),
              iconSize: [140, 16],
              iconAnchor: [70, 8],
            })}
          />
        );
      })}
    </Pane>
  );
}
