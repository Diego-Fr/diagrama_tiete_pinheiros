import type { Feature, FeatureCollection } from "geojson";
import { WFS_BASE } from "@/config/rivers";

/**
 * Busca corpos hídricos/reservatórios (WFS do DAEE) — feature por feature,
 * não tudo de uma vez.
 *
 * **Achado real (2026-09-19)**, testado direto contra o serviço antes de
 * escrever qualquer coisa: pedir a camada `corpos_hidricos_ribeira`
 * inteira (ou mesmo só 5 das 8 features) faz o GeoServer truncar a
 * resposta no meio de forma CONSISTENTE (mesmo byte exato repetido em
 * várias tentativas — não é flakiness de rede). Isolando feature por
 * feature (`count=1&startIndex=i`), achei a causa: 1 feature específica
 * (índice 4, "UHE França" na camada de hoje) tem geometria grande demais
 * pro servidor servir junto de qualquer outra coisa no mesmo request —
 * sozinha ela TAMBÉM trunca. As outras 7 respondem rápido e completas,
 * cada uma sozinha ou em pequenos grupos.
 *
 * Por isso a busca é sempre 1 feature por vez, em paralelo — uma feature
 * ruim (resposta truncada = JSON inválido) só derruba ELA MESMA
 * (`fetchOneFeature` devolve `null`, filtrado depois), as outras 7
 * aparecem normal. Sem isso (pedindo tudo de uma vez, como o
 * `RiversLayer`/`api/rivers.ts` faz pros rios) a camada inteira falhava
 * silenciosamente (react-query cai em erro, `WaterBodiesLayer` não
 * desenha nada).
 */

/** `resultType=hits` (WFS 2.0) — só a contagem, sem baixar geometria
 * nenhuma; request leve, não sofre do problema acima (não tem geometria
 * no corpo da resposta). */
async function countFeatures(typeName: string, signal?: AbortSignal): Promise<number> {
  const params = new URLSearchParams({
    service: "WFS",
    version: "2.0.0",
    request: "GetFeature",
    typeNames: `sibh:${typeName}`,
    resultType: "hits",
  });
  const res = await fetch(`${WFS_BASE}?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error(`waterBodies ${typeName}: HTTP ${res.status} (hits)`);
  }
  const xml = await res.text();
  const match = xml.match(/numberMatched="(\d+)"/);
  return match ? Number(match[1]) : 0;
}

async function fetchOneFeature(
  typeName: string,
  index: number,
  signal?: AbortSignal,
): Promise<Feature | null> {
  const params = new URLSearchParams({
    service: "WFS",
    version: "2.0.0",
    request: "GetFeature",
    typeNames: `sibh:${typeName}`,
    outputFormat: "application/json",
    count: "1",
    startIndex: String(index),
  });
  const res = await fetch(`${WFS_BASE}?${params.toString()}`, { signal });
  if (!res.ok) return null;
  try {
    const body = (await res.json()) as FeatureCollection;
    return body.features?.[0] ?? null;
  } catch {
    // JSON truncado/inválido — essa feature específica falhou, segue o jogo.
    return null;
  }
}

async function fetchOneLayer(
  typeName: string,
  signal?: AbortSignal,
): Promise<Feature[]> {
  const total = await countFeatures(typeName, signal).catch(() => 0);
  if (total === 0) return [];
  const results = await Promise.all(
    Array.from({ length: total }, (_, i) => fetchOneFeature(typeName, i, signal)),
  );
  return results.filter((f): f is Feature => f != null);
}

/** Busca as camadas de corpos hídricos e devolve uma FeatureCollection
 * única — mesma assinatura de `fetchRivers` (`api/rivers.ts`), só que
 * feature-por-feature por dentro (ver comentário no topo do arquivo). */
export async function fetchWaterBodies(
  typeNames: string[],
  signal?: AbortSignal,
): Promise<FeatureCollection> {
  const layers = await Promise.all(
    typeNames.map((name) => fetchOneLayer(name, signal)),
  );
  return {
    type: "FeatureCollection",
    features: layers.flat(),
  };
}
