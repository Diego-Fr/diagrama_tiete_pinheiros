/**
 * Estrutura do menu principal — reflete a navbar do app Rails em produção
 * (print do usuário, 2026-09-12). "Operação" existe lá mas foi pedido pra
 * não entrar aqui.
 *
 * **Links de verdade (2026-09-18, pedido do usuário)**: "o nav bar que vc
 * monta sem link, todos eles vao para o dns do sibh
 * https://apps.spaguas.sp.gov.br/sibh" + a lista de rotas que ele passou.
 * Cada item abre no domínio de produção do Rails (`SIBH_BASE_URL`) na
 * MESMA aba (sem `target`, ao contrário do logo — `AppNavbar.tsx` — que
 * abre em nova; pedido do usuário: "acho que nao precisa ser _blank,
 * pode ser self") — este app React é só a SPA do diagrama, uma peça
 * dentro desse site maior; as outras telas (Dados/Mapas/Cadastro) vivem
 * lá. Os 2 itens de "Diagramas" apontam pra
 * essa MESMA SPA (`/diagramas/tiete_pinheiros/`), só que com querystring
 * diferente (`dg=`) — é assim que a troca de bacia (Tietê↔Ribeira) e o
 * formato/tamanho da caixa (`bf=completo&bs=grande`) são resolvidos no
 * primeiro carregamento (`useSettings.ts`/`loadQueryOverrides`).
 */
export interface NavSubItem {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  items: NavSubItem[];
}

const SIBH_BASE_URL = "https://apps.spaguas.sp.gov.br/sibh";

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dados",
    items: [
      { label: "Fluviométricos", href: `${SIBH_BASE_URL}/graficos?station_type=flu` },
      { label: "Pluviométricos", href: `${SIBH_BASE_URL}/graficos?station_type=plu` },
      { label: "Dados Históricos", href: `${SIBH_BASE_URL}/historical_measurements` },
    ],
  },
  {
    label: "Mapas",
    items: [
      { label: "Mapa Geral", href: `${SIBH_BASE_URL}/mapa` },
      { label: "Chuva Agora", href: `${SIBH_BASE_URL}/chuva_agora` },
    ],
  },
  {
    label: "Diagramas",
    items: [
      {
        label: "Tietê / Pinheiros",
        href: `${SIBH_BASE_URL}/diagramas/tiete_pinheiros/?vw=flow&dg=tiete-pinheiros&bf=completo&bs=grande`,
      },
      {
        label: "Ribeira de Iguape",
        href: `${SIBH_BASE_URL}/diagramas/tiete_pinheiros/?vw=flow&dg=ribeira-iguape&bf=completo&bs=grande`,
      },
      // Paraíba do Sul escondido por ora (ver `config/diagrams.ts`).
      // {
      //   label: "Paraíba do Sul",
      //   href: `${SIBH_BASE_URL}/diagramas/tiete_pinheiros/?vw=flow&dg=paraiba-sul&bf=completo&bs=grande`,
      // },
    ],
  },
  {
    label: "Cadastro",
    items: [{ label: "Lista de Postos", href: `${SIBH_BASE_URL}/stations` }],
  },
];
