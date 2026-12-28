import { StatusAtosAdministrativos } from "@/types/designacao";

export type TipoConsultaRelatorio = "DESIGNACAO" | "CESSACAO";

/** Cargo do filtro "Cargo": os inativos aparecem desabilitados. */
export interface CargoRelatorio {
  codigoCargo: number;
  nomeCargo: string;
  ativo: boolean;
}

export interface OpcaoRelatorio {
  value: string;
  label: string;
  /** Texto de apoio exibido abaixo do rótulo na lista. */
  description?: string;
  /** Texto curto da etiqueta quando a opção está selecionada. */
  tagLabel?: string;
  disabled?: boolean;
}

/** Valores do formulário de filtros da tela de relatórios. */
export interface RelatorioFiltrosForm {
  tipo: TipoConsultaRelatorio;
  /** Exclusivo da consulta de cessação. */
  cessacao_por_remocao: string[];
  codigos_dre: string[];
  numero_sei: string;
  tipos_unidade: string[];
  codigos_ue: string[];
  nome_substituto: string;
  rf_substituto: string;
  nome_titular: string;
  rf_titular: string;
  cargos: string[];
  status_publicacao: string[];
  numero_portaria: string;
  anos_portaria: string[];
  periodo?: { from?: Date; to?: Date } | null;
  tipos_impedimento: string[];
  titulos: string[];
}

/**
 * Query params dos endpoints de relatório. Listas vão separadas por vírgula
 * (OU dentro do filtro, E entre filtros). O tipo de consulta não é
 * parâmetro: define o endpoint (designações ou cessações).
 */
export interface RelatorioFiltrosParams {
  dre?: string;
  numero_sei?: string;
  tipo_unidade?: string;
  ue?: string;
  nome_substituto?: string;
  rf_substituto?: string;
  nome_titular?: string;
  rf_titular?: string;
  cargo?: string;
  situacao_doc?: string;
  numero_portaria?: string;
  ano_portaria?: string;
  tipo_impedimento?: string;
  periodo_inicio?: string;
  periodo_fim?: string;
  /** Só no relatório de cessações. */
  cessacao_por_remocao?: string;
  /** Ainda não suportado pelo backend. */
  titulo?: string;
}

/** Linha do relatório retornada pelo backend. */
export interface RelatorioRegistro {
  id: number;
  dre: string | null;
  tipo_unidade: string | null;
  unidade_educacional: string | null;
  codigo_ue: string | null;
  nome_substituto: string | null;
  rf_substituto: string | null;
  nome_titular: string | null;
  rf_titular: string | null;
  cargo_codigo: number | null;
  cargo: string | null;
  doc: string | null;
  situacao_doc: StatusAtosAdministrativos | null;
  situacao_doc_display: string | null;
  numero_portaria: number | null;
  ano_portaria: string | null;
  numero_sei: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  tipo_impedimento: string | null;
  /** Sempre nulo por enquanto: o título ainda não é gravado na designação. */
  provimento_cargo: string | null;
  // Somente no relatório de cessações.
  designacao_id?: number;
  data_cessacao?: string | null;
  remocao?: boolean;
}

export type ColunaRelatorio =
  | "dre"
  | "tipo_unidade"
  | "unidade_educacional"
  | "nome_substituto"
  | "rf_substituto"
  | "nome_titular"
  | "rf_titular"
  | "cargo"
  | "numero_sei"
  | "numero_portaria"
  | "ano_portaria"
  | "situacao_doc"
  | "doc"
  | "data_inicio"
  | "data_fim"
  | "data_cessacao"
  | "remocao"
  | "tipo_impedimento"
  | "provimento_cargo";

export interface ExportarRelatorioPayload extends RelatorioFiltrosParams {
  tipo: TipoConsultaRelatorio;
  colunas: ColunaRelatorio[];
}
