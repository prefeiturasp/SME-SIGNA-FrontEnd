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
