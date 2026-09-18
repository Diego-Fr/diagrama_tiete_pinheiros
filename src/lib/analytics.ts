import ReactGA from "react-ga4";

/** Google Analytics 4 (2026-09-18, pedido do usuário: "use ReactGA com
 * esse código... vincular a página a meu analytics"). ID de medição fixo
 * — não é segredo (GA4 é público por natureza, vai em qualquer request de
 * coleta feita pelo próprio navegador do visitante), então não precisa de
 * variável de ambiente/proxy como as APIs do SIBH. */
const GA_MEASUREMENT_ID = "G-YNVNQE0KN4";

let initialized = false;

/** Chamar 1x, o mais cedo possível (`main.tsx`, antes do primeiro render)
 * — sem isso `trackPageview` não manda nada (silenciosamente, não quebra
 * o app se faltar). `typeof window` guarda contra SSR/teste, que esse
 * app não tem hoje mas é barato de não assumir. */
export function initAnalytics(): void {
  if (initialized || typeof window === "undefined") return;
  // `send_page_view: false` — sem isso o GA4 manda um pageview automático
  // (genérico, sem o `page`/`title` sintéticos) JUNTO com o 1º
  // `trackPageview` que `App.tsx` já manda (`useEffect` no mount) — dois
  // hits pra um load só. Testado com tráfego real (headless contra o ID
  // de verdade): confirmado 2 hits distintos no `/g/collect` antes desse
  // fix. Com isso desligado, só o pageview explícito conta.
  ReactGA.initialize(GA_MEASUREMENT_ID, { gtagOptions: { send_page_view: false } });
  initialized = true;
}

/** SPA sem router (`view`/`diagramId` são estado, não rota de verdade) —
 * cada troca relevante (mapa↔diagrama, Tietê↔Ribeira) manda um pageview
 * "virtual" pra aparecer separado no Analytics, com um `page` sintético
 * que reflete o estado (não a URL real, que não muda). */
export function trackPageview(path: string, title?: string): void {
  if (!initialized) return;
  ReactGA.send({ hitType: "pageview", page: path, title });
}
