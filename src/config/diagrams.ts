import type { Region } from "@/types/station";

export interface DiagramOption {
  id: string;
  label: string;
  /** Bacia/área de interesse desse diagrama — decide qual dataset de postos
   * (`REGION_STATIONS`) e qual pacote curado (`FLOW_DIAGRAMS`) usar. */
  region: Region;
}

/**
 * Diagramas disponíveis no menu do título — cada um é uma área de
 * interesse/bacia diferente (2026-09-14: Tietê/Pinheiros e Ribeira de
 * Iguape). Selecionar troca o dataset de postos do mapa E o diagrama
 * curado, ver `App.tsx`/`AppTitleMenu.tsx`.
 */
export const AVAILABLE_DIAGRAMS: DiagramOption[] = [
  { id: "tiete-pinheiros", label: "Diagrama Tietê / Pinheiros", region: "tiete" },
  { id: "ribeira-iguape", label: "Diagrama Ribeira de Iguape", region: "ribeira" },
  // Paraíba do Sul ESCONDIDO (2026-12-17, pedido do usuário: "ainda não
  // foi totalmente desenvolvido e validado, futuramente voltamos com ele").
  // Todo o resto continua no código (região `paraiba`, `flowDiagramParaiba.ts`,
  // `stations_paraiba.raw.json`) — fora daqui some do seletor do título, o
  // `?dg=paraiba-sul` deixa de ser aceito e um valor salvo cai pro padrão.
  // Pra reativar: descomentar a linha abaixo + o link em `config/nav.ts`.
  // { id: "paraiba-sul", label: "Diagrama Paraíba do Sul", region: "paraiba" },
];
