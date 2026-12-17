/**
 * Diagrama unifilar da bacia do PARAÍBA DO SUL (2026-12-07) — 3ª bacia do
 * app, mesmo padrão de arquitetura do Tietê (`flowDiagram.ts`) e do Ribeira
 * (`flowDiagramRibeira.ts`).
 *
 * **1º passo: só a topologia** (canos, barragens, rótulos). **2º passo
 * (mesmo dia):** 10 postos em `stations_paraiba.raw.json` — 9 com caixa
 * (o "Paraibuna (UHE Jusante)" entra na caixa do reservatório Paraibuna,
 * via `jusante_prefix_id`). Cada posto tem uma junção `j-pt-*`/`j-uhe-*`
 * no cano, ligada à caixa por um leader. A ordem no tronco segue a
 * longitude real (montante→jusante): Santa Branca → Guararema → Jacareí →
 * SJC → Pinda (captação) → Pinda (Várzea) → Potim → Guaratinguetá (Rio
 * Comprido) → Funil.
 *
 * **Coordenadas medidas na imagem de referência** (1695×932px, enviada na
 * conversa) com detecção de pixel azul por linha/coluna (mesmo método do
 * Ribeira). Cada `x`/`y` aqui é o EIXO (centro da espessura) da linha na
 * imagem, 1:1 — sem deslocamento de origem (o `fitView` enquadra).
 *
 * **Sentido da vazão** (setas da imagem) — mesma regra dos outros
 * diagramas: em cada pipe `from` = ponto mais a JUSANTE, `to` = mais a
 * montante (a animação corre de `to` pra `from`, ver `flowDiagram.ts`).
 *   - Paraitinga: leste → oeste (nasce perto de Cunha, passa pelo
 *     reservatório Paraitinga, segue pra oeste).
 *   - Paraibuna: leste → oeste, reservatório Paraibuna, sobe e encontra o
 *     Paraitinga (x=617) — dali pra frente na vida real já é o Paraíba do
 *     Sul, mas a imagem mantém o rótulo "Rio Paraitinga" no trecho.
 *   - Ribeirão do Chapéu e Rio Jacuí: "L" que corre pra oeste e sobe até
 *     o Paraitinga.
 *   - Paraíba do Sul: sobe pela esquerda (x=215, UHE Santa Branca) e
 *     corre oeste → leste no tronco (y=395) até depois da UHE Funil.
 *   - Rio Jaguari: oeste → leste (UHE Jaguari), desce até o tronco.
 */
import type {
  FlowBarragePosition,
  FlowDiagramConfig,
  FlowJunction,
  FlowPipe,
  FlowRiverLabel,
  FlowSimpleBarrage,
  FlowStationPosition,
} from "./flowShared";

// ---- Eixos medidos (px da imagem) ----
/** Tronco do Paraíba do Sul (faixa azul y=382–408). */
const TRUNK_Y = 395;
/** Trecho vertical esquerdo do Paraíba (x=202–229), sobe da curva até o tronco. */
const LEFT_X = 215;
/** Rio Paraitinga, horizontal de baixo (y=688–715). */
const PARAITINGA_Y = 701;
/** Rio Paraibuna, horizontal (y=830–851). */
const PARAIBUNA_Y = 843;
/** Trecho vertical que liga a saída do Paraibuna ao Paraitinga (x=608–622). */
const PARAIBUNA_OUT_X = 617;
/** Rio Jaguari: horizontal de cima (y=136–155) e vertical (x=634–662). */
const JAGUARI_Y = 145;
const JAGUARI_X = 648;
/** Afluente sem nome que entra no Jaguari (y=265–288). */
const JAGUARI_TRIB_Y = 277;
/** Pé horizontal do Ribeirão do Chapéu e do Rio Jacuí (y=774–798). */
const LOW_TRIB_Y = 786;
const CHAPEU_X = 857;
const JACUI_X = 1282;
/** Reservatórios Paraitinga/Paraibuna alinhados no mesmo x — o canal de
 * interligação entre os dois vira uma reta vertical. */
const RES_X = 741;

/** Afastamento padrão da caixa em relação ao cano (acima/abaixo). */
const OFF = 75;

/** Posto → junção do cano (o leader liga uma à outra). */
const STATION_ANCHORS: { stationId: number; junction: string }[] = [
  { stationId: 14865, junction: "j-uhe-santabranca" }, // Jacareí (UHE Santa Branca Barramento) — reservatório
  { stationId: 33858, junction: "j-pt-santabranca" }, // Santa Branca (River's Restaurante)
  { stationId: 35442, junction: "j-pt-guararema" }, // Guararema (Captação)
  { stationId: 660, junction: "j-pt-jacarei" }, // Jacareí
  { stationId: 667, junction: "j-pt-sjc" }, // São José dos Campos (Jardim Telespark)
  { stationId: 35607, junction: "j-pt-pindacapt" }, // Pindamonhangaba (Captação)
  { stationId: 671, junction: "j-pt-varzea" }, // Pindamonhangaba (Várzea do Paraíba)
  { stationId: 673, junction: "j-pt-riocomprido" }, // Guaratinguetá (Rio Comprido)
  { stationId: 15001, junction: "j-uhe-paraibuna" }, // Paraibuna (UHE Barramento) — reservatório (+ jusante 33174)
];

export const FLOW_STATION_POSITIONS: FlowStationPosition[] = [
  // Vertical esquerdo — Guararema e o reservatório Santa Branca do lado
  // de fora do laço; Santa Branca (rio) pra dentro.
  { stationId: 35442, x: LEFT_X - 115, y: 440 },
  { stationId: 14865, x: LEFT_X - 115, y: 595 },
  { stationId: 33858, x: LEFT_X + 130, y: 500 },
  // Tronco — alterna acima/abaixo pra não encostar.
  { stationId: 660, x: 440, y: TRUNK_Y - 60 }, // abaixo do afluente do Jaguari (y=277)
  { stationId: 667, x: 740, y: TRUNK_Y + OFF },
  { stationId: 35607, x: 880, y: TRUNK_Y - OFF },
  { stationId: 671, x: 1000, y: TRUNK_Y + OFF },
  { stationId: 673, x: 1200, y: TRUNK_Y - OFF },
  // Reservatório Paraibuna — embaixo do ícone.
  { stationId: 15001, x: RES_X, y: PARAIBUNA_Y + 135 },
];

export const FLOW_POSITION_BY_STATION_ID = new Map(
  FLOW_STATION_POSITIONS.map((p) => [p.stationId, p] as const),
);

export const FLOW_JUNCTIONS: FlowJunction[] = [
  // ---- Paraíba do Sul: vertical esquerdo + tronco ----
  { id: "j-ps-corner-bottom", x: LEFT_X, y: PARAITINGA_Y }, // curva Paraitinga → Paraíba
  { id: "j-uhe-santabranca", x: LEFT_X, y: 568 },
  { id: "j-pt-santabranca", x: LEFT_X, y: 500 }, // logo a jusante da barragem
  { id: "j-pt-guararema", x: LEFT_X, y: 440 },
  { id: "j-ps-corner-top", x: LEFT_X, y: TRUNK_Y }, // curva pro tronco
  { id: "j-pt-jacarei", x: 463, y: TRUNK_Y },
  { id: "j-jaguari-foz", x: JAGUARI_X, y: TRUNK_Y }, // confluência Jaguari × Paraíba
  { id: "j-pt-sjc", x: 722, y: TRUNK_Y }, // São José dos Campos
  // Daqui até o Funil os x foram redistribuídos em relação à imagem: os 2
  // postos de Pindamonhangaba (captação e Várzea do Paraíba) caíam no
  // mesmo ponto da referência.
  { id: "j-pt-pindacapt", x: 880, y: TRUNK_Y },
  { id: "j-pt-varzea", x: 1000, y: TRUNK_Y },
  { id: "j-pt-potim", x: 1100, y: TRUNK_Y }, // sem posto ainda
  { id: "j-pt-riocomprido", x: 1200, y: TRUNK_Y }, // Guaratinguetá
  { id: "j-uhe-funil", x: 1387, y: TRUNK_Y },
  { id: "j-ps-end", x: 1578, y: TRUNK_Y }, // fim desenhado (jusante do Funil, restrição 700)

  // ---- Rio Jaguari ----
  { id: "j-jaguari-0", x: 264, y: JAGUARI_Y }, // ponta oeste (montante)
  { id: "j-uhe-jaguari", x: 455, y: JAGUARI_Y },
  { id: "j-jaguari-corner", x: JAGUARI_X, y: JAGUARI_Y }, // curva pra baixo
  { id: "j-jaguari-trib", x: JAGUARI_X, y: JAGUARI_TRIB_Y }, // onde o afluente entra
  { id: "j-jaguari-trib-0", x: 467, y: JAGUARI_TRIB_Y }, // ponta oeste do afluente

  // ---- Rio Paraitinga (leste → oeste) ----
  { id: "j-paraitinga-0", x: 1399, y: PARAITINGA_Y }, // ponta leste (montante)
  { id: "j-pt-estrcunha", x: 1340, y: PARAITINGA_Y }, // Estr. de Cunha
  { id: "j-jacui-foz", x: JACUI_X, y: PARAITINGA_Y },
  { id: "j-pt-jusjacui", x: 1220, y: PARAITINGA_Y }, // Jusante Jacuí
  { id: "j-pt-barrovermelho", x: 1100, y: PARAITINGA_Y },
  { id: "j-pt-passarela", x: 975, y: PARAITINGA_Y }, // Passarela / S. L. do Paraitinga
  { id: "j-chapeu-foz", x: CHAPEU_X, y: PARAITINGA_Y },
  { id: "j-uhe-paraitinga", x: RES_X, y: PARAITINGA_Y },
  { id: "j-paraibuna-foz", x: PARAIBUNA_OUT_X, y: PARAITINGA_Y },

  // ---- Ribeirão do Chapéu ("L": pé leste → sobe) ----
  { id: "j-chapeu-corner", x: CHAPEU_X, y: LOW_TRIB_Y },
  { id: "j-chapeu-0", x: 1130, y: LOW_TRIB_Y },

  // ---- Rio Jacuí ("L": pé leste → sobe) ----
  { id: "j-jacui-corner", x: JACUI_X, y: LOW_TRIB_Y },
  { id: "j-pt-foz-jacui", x: JACUI_X, y: 745 }, // posto "Foz" no vertical
  { id: "j-jacui-0", x: 1422, y: LOW_TRIB_Y },

  // ---- Rio Paraibuna (leste → oeste, sobe até o Paraitinga) ----
  { id: "j-paraibuna-0", x: 1176, y: PARAIBUNA_Y }, // ponta leste (montante)
  { id: "j-uhe-paraibuna", x: RES_X, y: PARAIBUNA_Y },
  { id: "j-paraibuna-corner", x: PARAIBUNA_OUT_X, y: PARAIBUNA_Y },
];

const pipe = (id: string, from: string, to: string, river: string): FlowPipe => ({
  id,
  from,
  to,
  river,
});

/** `from` = jusante, `to` = montante (ver cabeçalho). */
export const FLOW_PIPES: FlowPipe[] = [
  // Paraíba do Sul — vertical esquerdo (sobe) + tronco (oeste → leste).
  pipe("p-ps-0", "j-uhe-santabranca", "j-ps-corner-bottom", "paraiba"),
  pipe("p-ps-1a", "j-pt-santabranca", "j-uhe-santabranca", "paraiba"),
  pipe("p-ps-1", "j-pt-guararema", "j-pt-santabranca", "paraiba"),
  pipe("p-ps-2", "j-ps-corner-top", "j-pt-guararema", "paraiba"),
  pipe("p-ps-3", "j-pt-jacarei", "j-ps-corner-top", "paraiba"),
  pipe("p-ps-4", "j-jaguari-foz", "j-pt-jacarei", "paraiba"),
  pipe("p-ps-5", "j-pt-sjc", "j-jaguari-foz", "paraiba"),
  pipe("p-ps-6a", "j-pt-pindacapt", "j-pt-sjc", "paraiba"),
  pipe("p-ps-6", "j-pt-varzea", "j-pt-pindacapt", "paraiba"),
  pipe("p-ps-7", "j-pt-potim", "j-pt-varzea", "paraiba"),
  pipe("p-ps-8", "j-pt-riocomprido", "j-pt-potim", "paraiba"),
  pipe("p-ps-9", "j-uhe-funil", "j-pt-riocomprido", "paraiba"),
  pipe("p-ps-10", "j-ps-end", "j-uhe-funil", "paraiba"),

  // Rio Jaguari — oeste → leste, depois desce até o tronco.
  pipe("p-jaguari-0", "j-uhe-jaguari", "j-jaguari-0", "jaguari"),
  pipe("p-jaguari-1", "j-jaguari-corner", "j-uhe-jaguari", "jaguari"),
  pipe("p-jaguari-2", "j-jaguari-trib", "j-jaguari-corner", "jaguari"),
  pipe("p-jaguari-3", "j-jaguari-foz", "j-jaguari-trib", "jaguari"),
  pipe("p-jaguari-trib-0", "j-jaguari-trib", "j-jaguari-trib-0", "jaguari-afluente"),

  // Rio Paraitinga — leste → oeste até a curva do Paraíba.
  pipe("p-paraitinga-0", "j-pt-estrcunha", "j-paraitinga-0", "paraitinga"),
  pipe("p-paraitinga-1", "j-jacui-foz", "j-pt-estrcunha", "paraitinga"),
  pipe("p-paraitinga-2", "j-pt-jusjacui", "j-jacui-foz", "paraitinga"),
  pipe("p-paraitinga-3", "j-pt-barrovermelho", "j-pt-jusjacui", "paraitinga"),
  pipe("p-paraitinga-4", "j-pt-passarela", "j-pt-barrovermelho", "paraitinga"),
  pipe("p-paraitinga-5", "j-chapeu-foz", "j-pt-passarela", "paraitinga"),
  pipe("p-paraitinga-6", "j-uhe-paraitinga", "j-chapeu-foz", "paraitinga"),
  pipe("p-paraitinga-7", "j-paraibuna-foz", "j-uhe-paraitinga", "paraitinga"),
  pipe("p-paraitinga-8", "j-ps-corner-bottom", "j-paraibuna-foz", "paraitinga"),

  // Ribeirão do Chapéu — pé (leste → oeste) e sobe até o Paraitinga.
  pipe("p-chapeu-0", "j-chapeu-corner", "j-chapeu-0", "chapeu"),
  pipe("p-chapeu-1", "j-chapeu-foz", "j-chapeu-corner", "chapeu"),

  // Rio Jacuí — pé (leste → oeste) e sobe até o Paraitinga.
  pipe("p-jacui-0", "j-jacui-corner", "j-jacui-0", "jacui"),
  pipe("p-jacui-1", "j-pt-foz-jacui", "j-jacui-corner", "jacui"),
  pipe("p-jacui-2", "j-jacui-foz", "j-pt-foz-jacui", "jacui"),

  // Rio Paraibuna — leste → oeste, depois sobe até o Paraitinga.
  pipe("p-paraibuna-0", "j-uhe-paraibuna", "j-paraibuna-0", "paraibuna"),
  pipe("p-paraibuna-1", "j-paraibuna-corner", "j-uhe-paraibuna", "paraibuna"),
  pipe("p-paraibuna-2", "j-paraibuna-foz", "j-paraibuna-corner", "paraibuna"),

  // Canal de interligação Paraitinga → Paraibuna (faixa azul-clara entre
  // os dois reservatórios na imagem).
  pipe("p-canal-res", "j-uhe-paraibuna", "j-uhe-paraitinga", "canal"),
];

export const FLOW_LEADERS: FlowPipe[] = STATION_ANCHORS.map(({ stationId, junction }) => ({
  id: `l-${stationId}`,
  from: junction,
  to: stationId,
  river: "paraiba",
}));

const LABEL_OFFSET = 16;

export const FLOW_RIVER_LABELS: FlowRiverLabel[] = [
  { id: "lbl-paraiba", text: "RIO PARAÍBA DO SUL", x: 480, y: TRUNK_Y + LABEL_OFFSET, angle: 0 },
  { id: "lbl-paraiba-2", text: "RIO PARAÍBA DO SUL", x: 1270, y: TRUNK_Y + LABEL_OFFSET, angle: 0 },
  { id: "lbl-jaguari", text: "RIO JAGUARI", x: JAGUARI_X - LABEL_OFFSET, y: 320, angle: -90 },
  { id: "lbl-paraitinga", text: "RIO PARAITINGA", x: 470, y: PARAITINGA_Y - LABEL_OFFSET, angle: 0 },
  { id: "lbl-chapeu", text: "RIBEIRÃO DO CHAPÉU", x: 1000, y: LOW_TRIB_Y + LABEL_OFFSET, angle: 0 },
  { id: "lbl-jacui", text: "RIO JACUÍ", x: 1360, y: LOW_TRIB_Y + LABEL_OFFSET, angle: 0 },
  { id: "lbl-paraibuna", text: "RIO PARAIBUNA", x: 960, y: PARAIBUNA_Y + LABEL_OFFSET, angle: 0 },
];

/** Nenhuma barragem com status de comporta via API (só o Tietê tem). */
export const FLOW_BARRAGE_POSITIONS: FlowBarragePosition[] = [];
export const FLOW_BARRAGE_POSITION_BY_ID = new Map<string, FlowBarragePosition>();

/** As 5 UHEs/reservatórios da imagem — ícone estático sobre a junção
 * `j-uhe-*` de mesmo nome (pronta pro leader do posto de reservatório). */
export const FLOW_SIMPLE_BARRAGES: FlowSimpleBarrage[] = [
  { id: "uhe-jaguari", name: "UHE Jaguari", x: 455, y: JAGUARI_Y },
  { id: "uhe-santabranca", name: "UHE Santa Branca", x: LEFT_X, y: 568 },
  { id: "uhe-paraitinga", name: "Res. Paraitinga", x: RES_X, y: PARAITINGA_Y },
  { id: "uhe-paraibuna", name: "UHE Paraibuna", x: RES_X, y: PARAIBUNA_Y },
  { id: "uhe-funil", name: "UHE Funil", x: 1387, y: TRUNK_Y },
];

/** Canto superior esquerdo está livre (na imagem é onde fica o título). */
export const FLOW_LOGO_POSITION = { x: 110, y: 200 };
export const FLOW_SIBH_LOGO_POSITION = { x: 110, y: 295 };

export const PARAIBA_FLOW_DIAGRAM: FlowDiagramConfig = {
  FLOW_STATION_POSITIONS,
  FLOW_POSITION_BY_STATION_ID,
  FLOW_JUNCTIONS,
  FLOW_PIPES,
  FLOW_LEADERS,
  FLOW_RIVER_LABELS,
  FLOW_BARRAGE_POSITIONS,
  FLOW_BARRAGE_POSITION_BY_ID,
  FLOW_SIMPLE_BARRAGES,
  FLOW_LOGO_POSITION,
  FLOW_SIBH_LOGO_POSITION,
};
