"use server";

import { postWithAuth } from "@/lib/serverRequest";

/**
 * Códigos das unidades que o backend usa para trocar `UNIDADE` e
 * `UNIDADE_PROPONENTE` pelo nome oficial cadastrado. Sem eles, ou se a
 * unidade não estiver cadastrada, vale o nome enviado em `dados`.
 */
export interface CodigosUnidadesTextoSei {
  /** EH da unidade proponente. */
  codigo_hierarquico?: string;
  /** Código EOL da unidade proponente. */
  ue?: string;
  /** Código EOL da UE do cargo base do indicado. */
  indicado_codigo_ue_cargo_base?: string;
  /** Código EOL da UE de lotação do indicado (a do cargo sobreposto, quando houver). */
  indicado_codigo_ue_lotacao?: string;
  indicado_possui_cargo_sobreposto?: boolean;
}

export interface TextoSeiPreviewPayload extends CodigosUnidadesTextoSei {
  tipo_portaria: string;
  tipo_ato_pai?: string;
  tipo_cargo: string;
  dados: Record<string, string>;
}

export interface TextoSeiPreviewResponse {
  modelo_portaria_id: number;
  texto: string;
}

export const gerarPreviewTextoSeiAction = async (
  payload: TextoSeiPreviewPayload
) => {
  return postWithAuth<TextoSeiPreviewPayload, TextoSeiPreviewResponse>(
    "/designacao/textos-sei/preview/",
    payload,
    "Erro ao gerar o texto da portaria"
  );
};
