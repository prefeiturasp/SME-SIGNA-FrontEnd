import { ModuloCargo, ModuloCargoPayload } from "@/types/modulo-cargo";


export interface CargosBaseFiltros {
  codigo_cargo?: string;
  grupamento?: string;
  descricao_resumida?: string;
  descricao_completa?: string;
  situacao_funcional?: string;
  status?: string;
  page?: number;
  page_size?: number;

}

export enum StatusCargosBase {
  ATIVO = 'ATIVO',
  INATIVO = 'INATIVO',
  EXTINTO = 'EXTINTO',
}


export interface CargosBasePaginada {
  count: number;
  next: string | null;
  previous: string | null;
  results: CargosBaseResponse[];
}

export interface TextosDePortariasPaginada {
  count: number;
  next: string | null;
  previous: string | null;
  results: TextosDePortariasResponse[];
}


export interface CargosBaseCamposComuns {
  grupamento: string;
  descricao_resumida: string;
  descricao_completa: string;
  descricao_eol: string;
  provimento?: string;
  situacao_funcional: string;
  utilizado_para_funcoes: boolean;
  utilizado_para_designacoes: boolean;
  utilizado_para_ste: boolean;
  utilizado_para_permutas: boolean;
  cargo_base_ficticio: boolean;
  testar_laudo: boolean;
  status: string;
  pesquisar_licencas_no_sigpec: boolean;
  quantidade_maxima_de_dias_de_licenca?: string;
  permite_substituicao: boolean;
  possui_periodo_fechado: boolean;
  data_fim_periodo: Date | null | string;
}

export interface CargosBaseResponse extends CargosBaseCamposComuns {
  id: number;
  codigo_cargo: string;
  grupamento_display?: string;
  /** Vem na consulta por id e nas respostas de cadastro/edição; não vem na listagem. */
  modulo?: ModuloCargo;
}

export interface CargosBaseCriarEditar extends CargosBaseCamposComuns {
  codigo_cargo: string;
  /**
   * Passo 3 do cadastro. Obrigatório no cadastro (sem ele o backend
   * retorna 400). Na edição é opcional: se enviado, substitui o módulo
   * inteiro; se omitido, o módulo atual é mantido.
   */
  modulo?: ModuloCargoPayload;
}

export interface TextosDePortariasResponse {
  id: number;
  tipo_ato_pai: string;
  tipo_portaria: string;
  tipo_de_ato: string;
  nome_modelo: string;
  status: string;
  criado_em: string;
  atualizado_em: string;
  texto_portaria: string;
  variaveis: string[];
  tipo_cargo: string;
  observacoes: string;
}


export interface Variavel {  
  display_name: string;
  value: string;
}

export type ArtigoUnidade = "a" | "o";

export interface UnidadeGestaoCampos {
  nome: string;
  codigo_hierarquico: string;
  dre: string;
  tipo_ue: string;
  codigo_ue: string;
  distrito: string;
  artigo: ArtigoUnidade;
  observacoes: string;
  codigo_hierarquico_ate_2018: string;
}

export interface UnidadeGestao extends UnidadeGestaoCampos {
  id: number;
  criado_em: string;
  atualizado_em: string;
}

export interface UnidadesGestaoPaginada {
  count: number;
  next: string | null;
  previous: string | null;
  results: UnidadeGestao[];
}

/** Filtros da API; `dre` e `tipo_ue` aceitam vários valores separados por vírgula. */
export interface UnidadesGestaoFiltros {
  nome?: string;
  codigo_hierarquico?: string;
  codigo_ue?: string;
  dre?: string;
  tipo_ue?: string;
}

/** Valores distintos cadastrados, usados nas opções dos filtros. */
export interface OpcoesFiltroUnidades {
  dres: string[];
  tipos_ue: string[];
}

export type TipoRemetente =
  | "CHEFE_GABINETE"
  | "COORDENADOR_COGEP"
  | "SECRETARIO_MUNICIPAL";

/** Campos editáveis do remetente (dados vigentes hoje). */
export interface RemetenteCampos {
  nome_assinante: string;
  cargo: string;
  /** Vazio quando não há órgão/unidade. */
  orgao: string;
  descricao_introducao: string;
  setor_responsavel: string;
  cabecalho_laudas: string;
  cabecalho_laudas_2: string;
  cabecalho_folhas_info: string;
  cabecalho_oficios: string;
  rodape_oficios: string;
}

/** Quem assina as portarias e os textos institucionais dos documentos. */
export interface Remetente extends RemetenteCampos {
  id: number;
  tipo: TipoRemetente;
  tipo_display: string;
  criado_em: string;
  atualizado_em: string;
}

/**
 * Edição do remetente. Sem período (datas nulas), a alteração vale por
 * tempo indeterminado; com ele, os dados voltam aos anteriores após a data
 * final. Datas no formato `YYYY-MM-DD`.
 */
export interface EditarRemetentePayload extends RemetenteCampos {
  data_inicio: string | null;
  data_fim: string | null;
  /** Id do motivo do período (lista de impedimentos); só com período. */
  motivo: number | null;
}

/**
 * Linha do histórico do remetente: um campo alterado ou o período de
 * vigência informado numa edição.
 */
export interface AlteracaoRemetente {
  /** Data e hora da edição (ISO). */
  data_alteracao: string;
  /** Tipo da alteração, ex.: "Alteração de nome". */
  alteracao: string;
  /** Novo valor ou período; nulo nos textos longos. */
  detalhe: string | null;
  /** Nome de quem fez a alteração. */
  responsavel: string | null;
}
