import { format } from "date-fns";
import { StatusAtosAdministrativos } from "@/types/designacao";
import {
  ColunaRelatorio,
  ConfiguracaoDeExibicao,
  OpcaoRelatorio,
  RelatorioFiltrosForm,
  RelatorioFiltrosParams,
  TipoConsultaRelatorio,
} from "@/types/relatorio";

/** Endpoints do backend para os relatórios. */
export const ENDPOINTS_RELATORIO = {
  designacoes: "/designacao/relatorios/designacoes/",
  cessacoes: "/designacao/relatorios/cessacoes/",
  // Ainda não existem no backend.
  exportar: "/designacao/relatorios/exportar/",
  titulos: "/designacao/relatorios/titulos-provimento/",
} as const;

export const endpointRelatorio = (tipo: TipoConsultaRelatorio) =>
  tipo === "CESSACAO" ? ENDPOINTS_RELATORIO.cessacoes : ENDPOINTS_RELATORIO.designacoes;

export const ANO_INICIAL_PORTARIA = 2017;

export const TIPOS_CONSULTA: { value: RelatorioFiltrosForm["tipo"]; label: string }[] = [
  { value: "DESIGNACAO", label: "Designação" },
  { value: "CESSACAO", label: "Cessação" },
];

export const SITUACOES_DOC: OpcaoRelatorio[] = [
  { value: StatusAtosAdministrativos.PUBLICADO, label: "Publicado" },
  { value: StatusAtosAdministrativos.NAO_PUBLICADO, label: "Aguardando publicação" },
];

export const OPCOES_CESSACAO_POR_REMOCAO: OpcaoRelatorio[] = [
  { value: "MARCADOS", label: "Marcados", description: "Somente cessações por remoção." },
  { value: "NAO_MARCADOS", label: "Não marcados", description: "Somente cessações por outros motivos." },
];

/** Anos da portaria, do atual até ANO_INICIAL_PORTARIA, em ordem decrescente. */
export const gerarAnosPortaria = (anoAtual = new Date().getFullYear()): OpcaoRelatorio[] =>
  Array.from({ length: Math.max(anoAtual - ANO_INICIAL_PORTARIA + 1, 0) }, (_, i) => {
    const ano = String(anoAtual - i);
    return { value: ano, label: ano };
  });

export const FILTROS_RELATORIO_PADRAO: RelatorioFiltrosForm = {
  tipo: "DESIGNACAO",
  cessacao_por_remocao: [],
  codigos_dre: [],
  numero_sei: "",
  tipos_unidade: [],
  codigos_ue: [],
  nome_substituto: "",
  rf_substituto: "",
  nome_titular: "",
  rf_titular: "",
  cargos: [],
  status_publicacao: [],
  numero_portaria: "",
  anos_portaria: [],
  periodo: null,
  tipos_impedimento: [],
  titulos: [],
};

/**
 * Com "Aguardando publicação" selecionado o período fica desabilitado:
 * esses registros ainda não têm data de publicação.
 */
export const periodoDesabilitado = (statusPublicacao: string[] | undefined) =>
  (statusPublicacao ?? []).includes(StatusAtosAdministrativos.NAO_PUBLICADO);

/** Há ao menos um filtro preenchido (o tipo de consulta não conta). */
export const possuiFiltros = (values: Partial<RelatorioFiltrosForm>) =>
  Object.entries(values).some(([chave, valor]) => {
    if (chave === "tipo") return false;
    if (Array.isArray(valor)) return valor.length > 0;
    if (valor && typeof valor === "object") {
      const periodo = valor as { from?: Date; to?: Date };
      return Boolean(periodo.from || periodo.to);
    }
    return typeof valor === "string" ? valor.trim() !== "" : Boolean(valor);
  });

const lista = (valores: string[] | undefined) =>
  valores && valores.length > 0 ? valores.join(",") : undefined;

// String vazia (após o trim) vira undefined e não é enviada.
const texto = (valor: string | undefined) => valor?.trim() || undefined;

const data = (valor: Date | undefined) => (valor ? format(valor, "yyyy-MM-dd") : undefined);

/** Converte os valores do formulário nos query params esperados pelo backend. */
export const montarParamsRelatorio = (values: RelatorioFiltrosForm): RelatorioFiltrosParams => {
  const semPeriodo = periodoDesabilitado(values.status_publicacao);

  const params: RelatorioFiltrosParams = {
    dre: lista(values.codigos_dre),
    numero_sei: texto(values.numero_sei),
    tipo_unidade: lista(values.tipos_unidade),
    ue: lista(values.codigos_ue),
    nome_substituto: texto(values.nome_substituto),
    rf_substituto: texto(values.rf_substituto),
    nome_titular: texto(values.nome_titular),
    rf_titular: texto(values.rf_titular),
    cargo: lista(values.cargos),
    situacao_doc: lista(values.status_publicacao),
    numero_portaria: texto(values.numero_portaria),
    ano_portaria: lista(values.anos_portaria),
    tipo_impedimento: lista(values.tipos_impedimento),
    periodo_inicio: semPeriodo ? undefined : data(values.periodo?.from),
    periodo_fim: semPeriodo ? undefined : data(values.periodo?.to),
    cessacao_por_remocao:
      values.tipo === "CESSACAO" ? lista(values.cessacao_por_remocao) : undefined,
    titulo: lista(values.titulos),
  };

  return Object.fromEntries(
    Object.entries(params).filter(([, valor]) => valor !== undefined)
  ) as RelatorioFiltrosParams;
};

interface DefinicaoColuna {
  key: ColunaRelatorio;
  title: string;
  width: number;
  apenasCessacao?: boolean;
  opcional?: boolean;
}

export const COLUNAS_RELATORIO: DefinicaoColuna[] = [
  { key: "dre", title: "DRE", width: 220 },
  { key: "tipo_unidade", title: "Tipo de unidade", width: 140 },
  { key: "unidade_educacional", title: "Unidade Educacional", width: 260 },
  { key: "nome_substituto", title: "Nome do substituto", width: 240 },
  { key: "rf_substituto", title: "RF do substituto", width: 140 },
  { key: "nome_titular", title: "Nome do titular", width: 240 },
  { key: "rf_titular", title: "RF do titular", width: 140 },
  { key: "cargo", title: "Cargo", width: 240 },
  { key: "numero_sei", title: "Número SEI", width: 190 },
  { key: "numero_portaria", title: "Número da portaria", width: 160 },
  { key: "ano_portaria", title: "Ano da portaria", width: 140 },
  { key: "situacao_doc", title: "Situação do DOC", width: 180 },
  { key: "doc", title: "Data do DOC", width: 140 },
  { key: "data_inicio", title: "Data de início", width: 140 },
  { key: "data_fim", title: "Data de término", width: 140 },
  { key: "data_cessacao", title: "Data da cessação", width: 150, apenasCessacao: true },
  { key: "remocao", title: "Cessação por remoção", width: 180, apenasCessacao: true, opcional: true },
  { key: "tipo_impedimento", title: "Tipo de impedimento", width: 200, opcional: true },
  { key: "provimento_cargo", title: "Título para provimento do cargo", width: 240, opcional: true },
];

export const COLUNAS_RELATORIO_PADRAO: ColunaRelatorio[] = COLUNAS_RELATORIO.filter(
  ({ opcional }) => !opcional
).map(({ key }) => key);

/** Colunas disponíveis no relatório do tipo informado. */
export const colunasDoTipo = (tipo: TipoConsultaRelatorio) =>
  COLUNAS_RELATORIO.filter((coluna) => tipo === "CESSACAO" || !coluna.apenasCessacao);

export const colunasObrigatoriasDoTipo = (tipo: TipoConsultaRelatorio) =>
  colunasDoTipo(tipo).filter(({ opcional }) => !opcional);

export const colunasOpcionaisDoTipo = (tipo: TipoConsultaRelatorio) =>
  colunasDoTipo(tipo).filter(({ opcional }) => opcional);

export const CONFIGURACAO_DE_EXIBICAO_PADRAO: ConfiguracaoDeExibicao = {
  colunas: COLUNAS_RELATORIO_PADRAO,
  agruparPor: null,
};

const mesmasColunas = (colunas: ColunaRelatorio[], outras: ColunaRelatorio[]) =>
  colunas.length === outras.length && colunas.every((coluna) => outras.includes(coluna));

export const configuracoesIguais = (
  configuracao: ConfiguracaoDeExibicao,
  outra: ConfiguracaoDeExibicao
) => configuracao.agruparPor === outra.agruparPor && mesmasColunas(configuracao.colunas, outra.colunas);

export const alternarColuna = (
  colunas: ColunaRelatorio[],
  coluna: ColunaRelatorio,
  marcada: boolean
): ColunaRelatorio[] => {
  const semColuna = colunas.filter((key) => key !== coluna);
  return marcada ? [...semColuna, coluna] : semColuna;
};
