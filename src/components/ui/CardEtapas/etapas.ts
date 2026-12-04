export type StatusEtapa = "concluida" | "ativa" | "bloqueada";

export interface Etapa {
  readonly numero: number;
  readonly titulo: string;
  readonly status: StatusEtapa;
}

export const TEXTOS_STATUS_ETAPA: Record<StatusEtapa, string> = {
  concluida: "Concluída",
  ativa: "Em andamento",
  bloqueada: "Indisponível",
};

export function definirStatusEtapa(indiceEtapa: number, indiceEtapaAtual: number): StatusEtapa {
  if (indiceEtapa < indiceEtapaAtual) return "concluida";
  if (indiceEtapa === indiceEtapaAtual) return "ativa";
  return "bloqueada";
}

export function montarEtapas(titulos: readonly string[], indiceEtapaAtual: number): Etapa[] {
  return titulos.map((titulo, indice) => ({
    numero: indice + 1,
    titulo,
    status: definirStatusEtapa(indice, indiceEtapaAtual),
  }));
}
