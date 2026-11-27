import type {
  CriterioFaixaModulo,
  ErroCampoModulo,
  FaixaModulo,
  ModuloCargo,
} from "@/types/modulo-cargo";
import {
  faixaModuloVazia,
  tipoUeModuloVazio,
  type FaixaModuloForm,
  type ModuloForm,
  type TipoUeModuloForm,
} from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";

// Cards de faixa do passo 3 do cadastro de cargo base, na ordem da tela.
// `chave` é o nome do grupo no payload/resposta do backend.
export const CRITERIOS_FAIXA_MODULO: ReadonlyArray<{
  chave: CriterioFaixaModulo;
  titulo: string;
  descricao: string;
}> = [
  {
    chave: "turmas",
    titulo: "Turmas",
    descricao: "Defina o valor do módulo conforme a quantidade de turmas.",
  },
  {
    chave: "turnos_diurnos",
    titulo: "Turnos diurnos",
    descricao: "Defina o valor do módulo conforme a quantidade de turnos diurnos.",
  },
  {
    chave: "turnos_vespertinos",
    titulo: "Turnos vespertinos",
    descricao:
      "Defina o valor do módulo conforme a quantidade de turnos vespertinos.",
  },
  {
    chave: "turnos_noturnos",
    titulo: "Turnos noturnos",
    descricao: "Defina o valor do módulo conforme a quantidade de turnos noturnos.",
  },
  {
    chave: "dre",
    titulo: "Diretoria Regional de Educação",
    descricao:
      "Defina o valor do módulo conforme a quantidade de DREs considerada no cálculo.",
  },
];

// Códigos de regra de negócio que o backend devolve em `codes`.
export const CODIGOS_ERRO_MODULO = {
  FAIXA_INVALIDA: "faixa_invalida",
  FAIXA_SOBREPOSTA: "faixa_sobreposta",
  TIPO_UE_REPETIDO: "tipo_ue_repetido",
  MODULO_OBRIGATORIO: "modulo_obrigatorio",
} as const;

export const MENSAGEM_ERRO_MODULO =
  "Existem campos inválidos no módulo do cargo. Verifique os campos destacados.";

const CAMPO_MODULO = "modulo";
const CHAVE_ERROS_GERAIS = "non_field_errors";

type CorpoErroBackend = {
  codes?: Record<string, unknown>;
  [campo: string]: unknown;
};

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function codigoNaPosicao(codes: unknown, indice: number): string | undefined {
  if (!Array.isArray(codes)) return undefined;
  const codigo = codes[indice];
  return typeof codigo === "string" ? codigo : undefined;
}

// Percorre a árvore de erros do DRF junto com a de `codes`:
// - lista de linhas (array de objetos): a posição entra no caminho
//   (`modulo.turmas.1.valor_final`);
// - erros de itens de um campo lista (objeto com chaves numéricas, como
//   em `tipos_ue`): ficam no próprio campo, sem a posição do item;
// - `non_field_errors`: ficam no caminho do pai.
function coletarErros(
  erros: unknown,
  codes: unknown,
  caminho: string,
  saida: ErroCampoModulo[],
): void {
  if (Array.isArray(erros)) {
    erros.forEach((item, indice) => {
      if (typeof item === "string") {
        saida.push({
          campo: caminho,
          mensagem: item,
          codigo: codigoNaPosicao(codes, indice),
        });
        return;
      }
      const codesItem = Array.isArray(codes) ? codes[indice] : undefined;
      coletarErros(item, codesItem, `${caminho}.${indice}`, saida);
    });
    return;
  }

  if (!ehObjeto(erros)) return;

  const codesObjeto = ehObjeto(codes) ? codes : {};
  for (const [chave, valor] of Object.entries(erros)) {
    const proximoCaminho =
      chave === CHAVE_ERROS_GERAIS || /^\d+$/.test(chave)
        ? caminho
        : `${caminho}.${chave}`;
    coletarErros(valor, codesObjeto[chave], proximoCaminho, saida);
  }
}

/**
 * Lê os erros do módulo na resposta 400 do cadastro/edição de cargo base.
 *
 * Retorna um item por mensagem, com o caminho no formato do react-hook-form
 * (ex.: `modulo.turmas.1.valor_final`, `modulo.tipos_unidade_educacional.0.tipos_ue`).
 * Erros gerais do módulo (ex.: módulo vazio) vêm com `campo: "modulo"`.
 * Retorna `null` quando a resposta não tem erros do módulo.
 */
export function interpretarErrosModulo(
  data: CorpoErroBackend | null | undefined,
): ErroCampoModulo[] | null {
  if (data?.[CAMPO_MODULO] === undefined) return null;

  const saida: ErroCampoModulo[] = [];
  coletarErros(data[CAMPO_MODULO], data.codes?.[CAMPO_MODULO], CAMPO_MODULO, saida);

  return saida.length ? saida : null;
}

/**
 * Mensagem geral para o aviso do formulário: quando o único erro é do
 * módulo em geral, usa a mensagem do backend; senão, pede para
 * verificar os campos destacados.
 */
export function mensagemErroModulo(erros: ErroCampoModulo[]): string {
  const apenasGerais = erros.every((erro) => erro.campo === CAMPO_MODULO);
  return apenasGerais ? erros[0].mensagem : MENSAGEM_ERRO_MODULO;
}

export const novaFaixaModuloForm = (): FaixaModuloForm => ({
  valor_inicial: "",
  valor_final: "",
  valor_modulo: "",
});

export const novoTipoUeModuloForm = (): TipoUeModuloForm => ({
  tipos_ue: [],
  valor_modulo: "",
});

export const moduloFormVazio = (): ModuloForm => ({
  turmas: [novaFaixaModuloForm()],
  turnos_diurnos: [novaFaixaModuloForm()],
  turnos_vespertinos: [novaFaixaModuloForm()],
  turnos_noturnos: [novaFaixaModuloForm()],
  dre: [novaFaixaModuloForm()],
  tipos_unidade_educacional: [novoTipoUeModuloForm()],
});

const faixasParaFormulario = (faixas: FaixaModulo[] | undefined): FaixaModuloForm[] =>
  faixas?.length
    ? faixas.map((faixa) => ({
        valor_inicial: String(faixa.valor_inicial),
        valor_final: String(faixa.valor_final),
        valor_modulo: String(faixa.valor_modulo),
      }))
    : [novaFaixaModuloForm()];

export function moduloParaFormulario(modulo: Partial<ModuloCargo> | null | undefined): ModuloForm {
  const configuracoes = modulo?.tipos_unidade_educacional ?? [];
  return {
    turmas: faixasParaFormulario(modulo?.turmas),
    turnos_diurnos: faixasParaFormulario(modulo?.turnos_diurnos),
    turnos_vespertinos: faixasParaFormulario(modulo?.turnos_vespertinos),
    turnos_noturnos: faixasParaFormulario(modulo?.turnos_noturnos),
    dre: faixasParaFormulario(modulo?.dre),
    tipos_unidade_educacional: configuracoes.length
      ? configuracoes.map((configuracao) => ({
          tipos_ue: [...configuracao.tipos_ue],
          valor_modulo: String(configuracao.valor_modulo),
        }))
      : [novoTipoUeModuloForm()],
  };
}

const faixasParaPayload = (faixas: FaixaModuloForm[]): FaixaModulo[] =>
  faixas
    .filter((faixa) => !faixaModuloVazia(faixa))
    .map((faixa) => ({
      valor_inicial: Number(faixa.valor_inicial),
      valor_final: Number(faixa.valor_final),
      valor_modulo: Number(faixa.valor_modulo),
    }));

export function moduloFormParaPayload(modulo: ModuloForm): ModuloCargo {
  return {
    turmas: faixasParaPayload(modulo.turmas),
    turnos_diurnos: faixasParaPayload(modulo.turnos_diurnos),
    turnos_vespertinos: faixasParaPayload(modulo.turnos_vespertinos),
    turnos_noturnos: faixasParaPayload(modulo.turnos_noturnos),
    dre: faixasParaPayload(modulo.dre),
    tipos_unidade_educacional: modulo.tipos_unidade_educacional
      .filter((configuracao) => !tipoUeModuloVazio(configuracao))
      .map((configuracao) => ({
        tipos_ue: configuracao.tipos_ue,
        valor_modulo: Number(configuracao.valor_modulo),
      })),
  };
}

export const CAMPO_ERRO_GERAL_MODULO = "modulo.root";

export function agruparErrosModuloPorCampo(
  erros: ErroCampoModulo[],
): Array<{ campo: string; mensagem: string }> {
  const mensagensPorCampo = new Map<string, string[]>();
  for (const erro of erros) {
    const campo = erro.campo === CAMPO_MODULO ? CAMPO_ERRO_GERAL_MODULO : erro.campo;
    mensagensPorCampo.set(campo, [...(mensagensPorCampo.get(campo) ?? []), erro.mensagem]);
  }
  return Array.from(mensagensPorCampo, ([campo, mensagens]) => ({
    campo,
    mensagem: mensagens.join(" "),
  }));
}
