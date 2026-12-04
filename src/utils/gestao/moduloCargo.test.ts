import { describe, expect, it } from "vitest";
import {
  CAMPO_ERRO_GERAL_MODULO,
  CRITERIOS_FAIXA_MODULO,
  MENSAGEM_ERRO_MODULO,
  agruparErrosModuloPorCampo,
  interpretarErrosModulo,
  mensagemErroModulo,
  moduloFormParaPayload,
  moduloFormVazio,
  moduloParaFormulario,
  novaFaixaModuloForm,
  novoTipoUeModuloForm,
} from "./moduloCargo";
import type { ModuloForm } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";

describe("CRITERIOS_FAIXA_MODULO", () => {
  it("segue as chaves do backend na ordem da tela", () => {
    expect(CRITERIOS_FAIXA_MODULO.map((c) => c.chave)).toEqual([
      "turmas",
      "turnos_diurnos",
      "turnos_vespertinos",
      "turnos_noturnos",
      "dre",
    ]);
  });
});

describe("interpretarErrosModulo", () => {
  it("retorna null sem corpo ou sem erros do módulo", () => {
    expect(interpretarErrosModulo(null)).toBeNull();
    expect(interpretarErrosModulo(undefined)).toBeNull();
    expect(
      interpretarErrosModulo({ codigo_cargo: ["Já existe."] }),
    ).toBeNull();
    expect(interpretarErrosModulo({ modulo: {} })).toBeNull();
  });

  it("monta o caminho das faixas com a posição da linha", () => {
    const erros = interpretarErrosModulo({
      modulo: {
        turmas: [
          {},
          {
            valor_inicial: ["A faixa de 10 a 20 se sobrepõe à faixa de 1 a 10."],
          },
        ],
        dre: [{ valor_final: ["Este campo é obrigatório."] }],
      },
      codes: {
        modulo: {
          turmas: [{}, { valor_inicial: ["faixa_sobreposta"] }],
          dre: [{ valor_final: ["required"] }],
        },
      },
    });

    expect(erros).toEqual([
      {
        campo: "modulo.turmas.1.valor_inicial",
        mensagem: "A faixa de 10 a 20 se sobrepõe à faixa de 1 a 10.",
        codigo: "faixa_sobreposta",
      },
      {
        campo: "modulo.dre.0.valor_final",
        mensagem: "Este campo é obrigatório.",
        codigo: "required",
      },
    ]);
  });

  it("deixa o erro de um item de tipos_ue no próprio campo", () => {
    const erros = interpretarErrosModulo({
      modulo: {
        tipos_unidade_educacional: [
          { tipos_ue: { "1": ['O tipo de UE "XPTO" não existe.'] } },
        ],
      },
      codes: {
        modulo: {
          tipos_unidade_educacional: [{ tipos_ue: { "1": ["invalid_choice"] } }],
        },
      },
    });

    expect(erros).toEqual([
      {
        campo: "modulo.tipos_unidade_educacional.0.tipos_ue",
        mensagem: 'O tipo de UE "XPTO" não existe.',
        codigo: "invalid_choice",
      },
    ]);
  });

  it("traz uma entrada por mensagem do mesmo campo", () => {
    const erros = interpretarErrosModulo({
      modulo: {
        tipos_unidade_educacional: [
          {},
          {
            tipos_ue: [
              'O tipo de UE "EMEF" já foi informado em outra configuração.',
              'O tipo de UE "EMEI" já foi informado em outra configuração.',
            ],
          },
        ],
      },
      codes: {
        modulo: {
          tipos_unidade_educacional: [
            {},
            { tipos_ue: ["tipo_ue_repetido", "tipo_ue_repetido"] },
          ],
        },
      },
    });

    expect(erros?.map((e) => [e.campo, e.codigo])).toEqual([
      ["modulo.tipos_unidade_educacional.1.tipos_ue", "tipo_ue_repetido"],
      ["modulo.tipos_unidade_educacional.1.tipos_ue", "tipo_ue_repetido"],
    ]);
  });

  it("coloca erros gerais do módulo em 'modulo'", () => {
    const erros = interpretarErrosModulo({
      modulo: { non_field_errors: ["Informe ao menos uma faixa."] },
      codes: { modulo: { non_field_errors: ["modulo_obrigatorio"] } },
    });

    expect(erros).toEqual([
      {
        campo: "modulo",
        mensagem: "Informe ao menos uma faixa.",
        codigo: "modulo_obrigatorio",
      },
    ]);
  });

  it("trata o campo modulo ausente no cadastro", () => {
    const erros = interpretarErrosModulo({
      modulo: ["Este campo é obrigatório."],
      codes: { modulo: ["required"] },
    });

    expect(erros).toEqual([
      { campo: "modulo", mensagem: "Este campo é obrigatório.", codigo: "required" },
    ]);
  });

  it("funciona sem codes", () => {
    const erros = interpretarErrosModulo({
      modulo: { turmas: [{ valor_modulo: ["O valor não pode ser negativo."] }] },
    });

    expect(erros).toEqual([
      {
        campo: "modulo.turmas.0.valor_modulo",
        mensagem: "O valor não pode ser negativo.",
        codigo: undefined,
      },
    ]);
  });
});

describe("mensagemErroModulo", () => {
  it("usa a mensagem do backend quando só há erro geral do módulo", () => {
    expect(
      mensagemErroModulo([{ campo: "modulo", mensagem: "Informe o módulo." }]),
    ).toBe("Informe o módulo.");
  });

  it("pede para verificar os campos quando há erro em linha", () => {
    expect(
      mensagemErroModulo([
        { campo: "modulo", mensagem: "Geral." },
        { campo: "modulo.turmas.0.valor_final", mensagem: "Linha." },
      ]),
    ).toBe(MENSAGEM_ERRO_MODULO);
  });
});

describe("interpretarErrosModulo - casos de borda", () => {
  it("ignora códigos que não são texto", () => {
    expect(
      interpretarErrosModulo({
        modulo: ["Módulo obrigatório."],
        codes: { modulo: [123] },
      }),
    ).toEqual([{ campo: "modulo", mensagem: "Módulo obrigatório.", codigo: undefined }]);
  });

  it("ignora valores que não são lista, texto nem objeto", () => {
    expect(interpretarErrosModulo({ modulo: { turmas: 42 } })).toBeNull();
  });
});

describe("linhas vazias do formulário do módulo", () => {
  it("cria uma faixa vazia", () => {
    expect(novaFaixaModuloForm()).toEqual({ valor_inicial: "", valor_final: "", valor_modulo: "" });
  });

  it("cria uma configuração de tipo de UE vazia", () => {
    expect(novoTipoUeModuloForm()).toEqual({ tipos_ue: [], valor_modulo: "" });
  });

  it("cria novas instâncias a cada chamada", () => {
    const primeira = novoTipoUeModuloForm();
    primeira.tipos_ue.push("EMEF");

    expect(novoTipoUeModuloForm().tipos_ue).toEqual([]);
  });
});

describe("moduloFormVazio", () => {
  it("começa com uma linha vazia em cada critério e em tipos de UE", () => {
    expect(moduloFormVazio()).toEqual({
      turmas: [novaFaixaModuloForm()],
      turnos_diurnos: [novaFaixaModuloForm()],
      turnos_vespertinos: [novaFaixaModuloForm()],
      turnos_noturnos: [novaFaixaModuloForm()],
      dre: [novaFaixaModuloForm()],
      tipos_unidade_educacional: [novoTipoUeModuloForm()],
    });
  });

  it("não compartilha listas entre chamadas", () => {
    const primeiro = moduloFormVazio();
    primeiro.turmas.push(novaFaixaModuloForm());

    expect(moduloFormVazio().turmas).toHaveLength(1);
  });
});

describe("moduloParaFormulario", () => {
  it("converte os números da API para texto", () => {
    expect(
      moduloParaFormulario({
        turmas: [
          { valor_inicial: 1, valor_final: 10, valor_modulo: 2 },
          { valor_inicial: 11, valor_final: 20, valor_modulo: 3 },
        ],
        turnos_diurnos: [],
        turnos_vespertinos: [],
        turnos_noturnos: [],
        dre: [{ valor_inicial: 0, valor_final: 0, valor_modulo: 0 }],
        tipos_unidade_educacional: [{ tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: 2 }],
      }),
    ).toEqual({
      turmas: [
        { valor_inicial: "1", valor_final: "10", valor_modulo: "2" },
        { valor_inicial: "11", valor_final: "20", valor_modulo: "3" },
      ],
      turnos_diurnos: [novaFaixaModuloForm()],
      turnos_vespertinos: [novaFaixaModuloForm()],
      turnos_noturnos: [novaFaixaModuloForm()],
      dre: [{ valor_inicial: "0", valor_final: "0", valor_modulo: "0" }],
      tipos_unidade_educacional: [{ tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: "2" }],
    });
  });

  it.each([null, undefined, {}])("usa o módulo vazio quando a API não envia o módulo (%j)", (modulo) => {
    expect(moduloParaFormulario(modulo)).toEqual(moduloFormVazio());
  });

  it("não reaproveita a lista de tipos de UE da resposta", () => {
    const tiposUe = ["EMEF"];
    const formulario = moduloParaFormulario({ tipos_unidade_educacional: [{ tipos_ue: tiposUe, valor_modulo: 1 }] });

    formulario.tipos_unidade_educacional[0].tipos_ue.push("CEI");

    expect(tiposUe).toEqual(["EMEF"]);
  });
});

describe("moduloFormParaPayload", () => {
  it("envia todas as chaves, com números e sem linhas vazias", () => {
    const formulario: ModuloForm = {
      turmas: [
        { valor_inicial: "1", valor_final: "10", valor_modulo: "2" },
        novaFaixaModuloForm(),
      ],
      turnos_diurnos: [novaFaixaModuloForm()],
      turnos_vespertinos: [],
      turnos_noturnos: [{ valor_inicial: "0", valor_final: "5", valor_modulo: "0" }],
      dre: [],
      tipos_unidade_educacional: [
        { tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: "2" },
        novoTipoUeModuloForm(),
      ],
    };

    expect(moduloFormParaPayload(formulario)).toEqual({
      turmas: [{ valor_inicial: 1, valor_final: 10, valor_modulo: 2 }],
      turnos_diurnos: [],
      turnos_vespertinos: [],
      turnos_noturnos: [{ valor_inicial: 0, valor_final: 5, valor_modulo: 0 }],
      dre: [],
      tipos_unidade_educacional: [{ tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: 2 }],
    });
  });

  it("gera listas vazias para o módulo sem nenhuma linha preenchida", () => {
    expect(moduloFormParaPayload(moduloFormVazio())).toEqual({
      turmas: [],
      turnos_diurnos: [],
      turnos_vespertinos: [],
      turnos_noturnos: [],
      dre: [],
      tipos_unidade_educacional: [],
    });
  });

  it("volta ao mesmo formulário quando convertido de ida e volta", () => {
    const formulario = moduloParaFormulario({
      turmas: [{ valor_inicial: 1, valor_final: 10, valor_modulo: 2 }],
      tipos_unidade_educacional: [{ tipos_ue: ["CEI DIRET"], valor_modulo: 4 }],
    });

    expect(moduloParaFormulario(moduloFormParaPayload(formulario))).toEqual(formulario);
  });
});

describe("agruparErrosModuloPorCampo", () => {
  it("junta as mensagens do mesmo campo e leva os erros gerais para modulo.root", () => {
    expect(
      agruparErrosModuloPorCampo([
        { campo: "modulo.turmas.0.valor_inicial", mensagem: "Faixa sobreposta." },
        { campo: "modulo.tipos_unidade_educacional.1.tipos_ue", mensagem: "EMEF repetido." },
        { campo: "modulo.tipos_unidade_educacional.1.tipos_ue", mensagem: "CEI repetido." },
        { campo: "modulo", mensagem: "Informe ao menos uma faixa." },
      ]),
    ).toEqual([
      { campo: "modulo.turmas.0.valor_inicial", mensagem: "Faixa sobreposta." },
      { campo: "modulo.tipos_unidade_educacional.1.tipos_ue", mensagem: "EMEF repetido. CEI repetido." },
      { campo: CAMPO_ERRO_GERAL_MODULO, mensagem: "Informe ao menos uma faixa." },
    ]);
  });

  it("retorna lista vazia sem erros", () => {
    expect(agruparErrosModuloPorCampo([])).toEqual([]);
  });

  it("usa modulo.root como campo do erro geral", () => {
    expect(CAMPO_ERRO_GERAL_MODULO).toBe("modulo.root");
  });
});
