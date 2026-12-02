export type StatusEtapa = "concluida" | "ativa" | "bloqueada";

export interface EtapaDesignacao {
  readonly numero: number;
  readonly titulo: string;
  readonly status: StatusEtapa;
}

export const TITULOS_ETAPAS_DESIGNACAO = [
  "Servidor indicado",
  "Designação",
  "Portaria",
] as const;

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

export function montarEtapasDesignacao(indiceEtapaAtual: number): EtapaDesignacao[] {
  return TITULOS_ETAPAS_DESIGNACAO.map((titulo, indice) => ({
    numero: indice + 1,
    titulo,
    status: definirStatusEtapa(indice, indiceEtapaAtual),
  }));
}
