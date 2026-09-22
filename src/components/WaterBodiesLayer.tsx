import { GeoJSON, Marker, Pane } from "react-leaflet";
import L, { type PathOptions } from "leaflet";
import type { Feature } from "geojson";
import { useWaterBodies } from "@/hooks/useWaterBodies";
import type { Region } from "@/types/station";

const STYLE: PathOptions = {
  color: "#1e5fbf",
  weight: 1,
  fillColor: "#5b9bd5",
  fillOpacity: 0.45,
};

function featureName(feature: Feature): string | null {
  const name = (feature.properties as Record<string, unknown> | undefined)?.nome;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

function escapeHtml(value: string): string {
  return value.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Centro (do bounding box, não centroide geométrico exato — mesma
 * simplificação já usada pro `labelAnchor` dos rios) da geometria da
 * feature — âncora do rótulo. */
function labelAnchor(feature: Feature): [number, number] | null {
  const bounds = L.geoJSON(feature).getBounds();
  if (!bounds.isValid()) return null;
  const center = bounds.getCenter();
  return [center.lat, center.lng];
}

interface WaterBodiesLayerProps {
  /** Área de interesse ativa — decide qual(is) camada(s) WFS buscar
   * (2026-09-19, `WATER_BODY_TYPE_NAMES_BY_REGION` em
   * `config/waterBodies.ts`). */
  region: Region;
}

/**
 * Corpos hídricos/reservatórios (WFS do DAEE, camada por bacia) numa pane
 * própria (z-index 340) — ACIMA do tile base (200) mas ABAIXO da pane dos
 * rios (350, `RiversLayer.tsx`), pra um reservatório não cobrir a linha
 * do rio que passa por cima/perto dele; bem abaixo das caixas de posto.
 * Polígono preenchido azul claro + contorno, **rótulo sempre visível**
 * com o nome (campo `nome` da feature, ex. "UHE Barra") no centro de
 * cada área (2026-09-19, pedido do usuário: "exibe a label do campo nome
 * dessa camada" — trocou o tooltip só-no-hover da versão anterior por um
 * marcador permanente, mesmo padrão visual do `.river-label` do
 * `RiversLayer`, só com cor própria pra distinguir dos rios).
 *
 * `key` com `region` no `<GeoJSON>` — mesmo motivo do `RiversLayer`:
 * react-leaflet não reaplica o layer Leaflet quando só `data` muda.
 */
export default function WaterBodiesLayer({ region }: WaterBodiesLayerProps) {
  const { data } = useWaterBodies(region);
  if (!data || data.features.length === 0) return null;

  return (
    <Pane name="water-bodies" style={{ zIndex: 340 }}>
      <GeoJSON key={`water-bodies-${region}`} data={data} style={() => STYLE} />
      {data.features.map((feature, i) => {
        const name = featureName(feature);
        if (!name) return null;
        const anchor = labelAnchor(feature);
        if (!anchor) return null;
        return (
          <Marker
            key={`water-body-label-${region}-${feature.id ?? i}`}
            position={anchor}
            interactive={false}
            icon={L.divIcon({
              className: "water-body-label",
              html: escapeHtml(name),
              iconSize: [140, 16],
              iconAnchor: [70, 8],
            })}
          />
        );
      })}
    </Pane>
  );
}
