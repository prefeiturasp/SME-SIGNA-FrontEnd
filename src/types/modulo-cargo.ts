// Tipos do módulo do cargo base (passo 3 do cadastro de cargo base).
// Espelham o contrato do backend (`ModuloCargoSerializer`): o mesmo formato
// é usado para gravar (cadastro/edição do cargo base) e para consultar.

/** Grupos de faixas, um por card da tela, na ordem da tela. */
export type CriterioFaixaModulo =
  | "turmas"
  | "turnos_diurnos"
  | "turnos_vespertinos"
  | "turnos_noturnos"
  | "dre";

/**
 * Uma linha "De" / "Até" / "Valor do módulo". Inteiros >= 0, com limites
 * inclusivos: 1 a 10 e 11 a 20 podem coexistir, 1 a 10 e 10 a 20 não.
 */
export interface FaixaModulo {
  valor_inicial: number;
  valor_final: number;
  valor_modulo: number;
}

/** Uma linha "Tipos de UE" / "Valor do módulo". */
export interface ConfiguracaoTipoUeModulo {
  /** Siglas vindas de `fetchTiposUnidadeEducacionalAction` (campo `codigo`). */
  tipos_ue: string[];
  valor_modulo: number;
}

/** Módulo como o backend devolve: todos os critérios sempre presentes. */
export type ModuloCargo = Record<CriterioFaixaModulo, FaixaModulo[]> & {
  tipos_unidade_educacional: ConfiguracaoTipoUeModulo[];
};

/**
 * Módulo enviado no cadastro/edição. Critérios sem faixa podem ser
 * omitidos ou enviados como lista vazia, mas é preciso ao menos uma faixa
 * ou uma configuração por tipo de UE. Na edição, o módulo enviado
 * substitui o anterior por inteiro, então cada linha deve vir completa.
 */
export type ModuloCargoPayload = Partial<ModuloCargo>;

export interface TipoUnidadeEducacional {
  codigo: string;
  descricao: string;
}

/**
 * Erro de validação de um campo do módulo, com o caminho no formato do
 * react-hook-form (ex.: `modulo.turmas.1.valor_final`), pronto para
 * `form.setError(campo, { message: mensagem })`.
 */
export interface ErroCampoModulo {
  campo: string;
  mensagem: string;
  codigo?: string;
}
