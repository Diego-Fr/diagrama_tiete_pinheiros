import type { Region } from "@/types/station";

/**
 * Camadas WFS de corpos hídricos/reservatórios por bacia (2026-09-19,
 * pedido do usuário: "adicione o wms do corpos_hidricos_ribeira... apenas
 * no diagrama do ribeira, vou fazer outra camada pro tiete depois" —
 * corrigido no mesmo dia: "desculpa, pode ser wfs mesmo, falei errado
 * entao" — é WFS, mesmo padrão do `RiversLayer`/`config/rivers.ts`, não
 * WMS). `tiete: []` de propósito — o usuário vai adicionar a camada dele
 * depois; já em formato de lista, pronto pra crescer sem mudar a forma
 * de mais nada.
 */
export const WATER_BODY_TYPE_NAMES_BY_REGION: Record<Region, string[]> = {
  tiete: [],
  ribeira: ["corpos_hidricos_ribeira"],
  paraiba: [],
};
