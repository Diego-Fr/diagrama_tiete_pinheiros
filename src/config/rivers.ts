import type { Region } from "@/types/station";

/** Serviço WFS de geodados do DAEE/SIBH. */
export const WFS_BASE = "https://geodados.daee.sp.gov.br/geoserver/sibh/ows";

/**
 * Camadas WFS a buscar por bacia (nome da feature type, sem o prefixo
 * `sibh:`) — cada área de interesse tem sua própria camada real (2026-09-18,
 * pedido do usuário: "coloca essa camada no mapa do diagrama do ribeira" +
 * `typeName=rio_ribeira_iguape`, mesmo padrão já usado pro Tietê). Uma
 * camada pode trazer várias features/rios — o sentido da vazão é resolvido
 * por rio (ver `RIVER_FLOW_DIRECTIONS`), não por camada.
 */
export const RIVER_TYPE_NAMES_BY_REGION: Record<Region, string[]> = {
  tiete: ["tiete_pinheiros"],
  ribeira: ["rio_ribeira_iguape"],
  paraiba: [],
};

export type FlowDirection = "up" | "down" | "left" | "right";

/**
 * Sentido da vazão por rio, casado por substring (case-insensitive) no
 * `NomeTrecho` da feature. Comparado com a orientação real da geometria de
 * cada trecho (RiversLayer) para decidir se a animação roda a favor ou contra
 * a ordem dos vértices do GeoJSON.
 */
export const RIVER_FLOW_DIRECTIONS: { match: RegExp; direction: FlowDirection }[] =
  [
    { match: /tiet/i, direction: "left" },
    { match: /pinheiros/i, direction: "up" },
    { match: /tamanduate/i, direction: "up" },
    { match: /aricanduva/i, direction: "up" },
    { match: /baqui/i, direction: "down" },
    // Ribeira de Iguape (2026-09-18) — corre de verdade OESTE→LESTE (do
    // interior/Alto Ribeira rumo ao litoral perto de Iguape/Cananéia),
    // fato geográfico já usado/confirmado pelo usuário no diagrama de
    // fluxo dessa bacia (`flowDiagramRibeira.ts`) — "right" = longitude
    // crescente, mesmo sentido.
    { match: /ribeira/i, direction: "right" },
  ];
