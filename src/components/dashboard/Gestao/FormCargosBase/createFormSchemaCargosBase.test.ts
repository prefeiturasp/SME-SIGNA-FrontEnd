import { describe, expect, it } from "vitest";
import createFormSchemaCargosBase, {
  createFormSchemaCargosBaseData,
  editFormSchemaCargosBase,
  MSG_MODULO_OBRIGATORIO,
  VALOR_MAXIMO_MODULO,
} from "./createFormSchemaCargosBase";

const validPayload: createFormSchemaCargosBaseData = {
  codigo_cargo: "1",
  grupamento: "DOCENTES",
  descricao_resumida: "Resumo",
  descricao_completa: "Descricao completa",
  descricao_eol: "Descricao EOL",
  situacao_funcional: "ATIVO",
  status: "ATIVO",
  utilizado_para_funcoes: true,
  utilizado_para_designacoes: false,
  utilizado_para_ste: true,
  utilizado_para_permutas: false,
  cargo_base_ficticio: false,
  testar_laudo: false,
  pesquisar_licencas_no_sigpec: true,
  quantidade_maxima_de_dias_de_licenca: "15",
  permite_substituicao: false,
  possui_periodo_fechado: false,
  data_fim_periodo: null,
  modulo: {
    turmas: [{ valor_inicial: "1", valor_final: "10", valor_modulo: "2" }],
    turnos_diurnos: [],
    turnos_vespertinos: [],
    turnos_noturnos: [],
    dre: [],
    tipos_unidade_educacional: [],
  },
};

const faixaVazia = { valor_inicial: "", valor_final: "", valor_modulo: "" };

describe("createFormSchemaCargosBase", () => {
  it("valida payload completo quando pesquisa de licenças está habilitada", () => {
    const result = createFormSchemaCargosBase.safeParse(validPayload);

    expect(result.success).toBe(true);
  });

  it("exige descricao_eol no cadastro", () => {
    const { descricao_eol: _descricaoEol, ...payloadSemDescricaoEol } = validPayload;

    const result = createFormSchemaCargosBase.safeParse(payloadSemDescricaoEol);

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["descricao_eol"] }),
    ]);
  });

  it("limita descricao_eol a 255 caracteres no cadastro", () => {
    expect(
      createFormSchemaCargosBase.safeParse({ ...validPayload, descricao_eol: "a".repeat(255) }).success,
    ).toBe(true);

    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      descricao_eol: "a".repeat(256),
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["descricao_eol"] }),
    ]);
  });

  it.each(["descricao_completa", "descricao_eol", "descricao_resumida"])(
    "rejeita %s vazia ou só com espaços no cadastro",
    (campo) => {
      ["", "   "].forEach((valor) => {
        const result = createFormSchemaCargosBase.safeParse({ ...validPayload, [campo]: valor });

        expect(result.success).toBe(false);
        expect(result.error?.issues).toEqual([
          expect.objectContaining({ message: "Campo obrigatório.", path: [campo] }),
        ]);
      });
    },
  );

  it("aceita cadastro sem provimento, com provimento vazio ou preenchido", () => {
    expect(createFormSchemaCargosBase.safeParse(validPayload).success).toBe(true);
    expect(createFormSchemaCargosBase.safeParse({ ...validPayload, provimento: "" }).success).toBe(true);

    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      provimento: "portando diploma de Pedagogia",
    });

    expect(result.success).toBe(true);
    expect(result.data?.provimento).toBe("portando diploma de Pedagogia");
  });

  it("permite quantidade vazia quando pesquisa de licenças está desabilitada", () => {
    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      pesquisar_licencas_no_sigpec: false,
      quantidade_maxima_de_dias_de_licenca: "",
    });

    expect(result.success).toBe(true);
  });

  it("permite quantidade ausente quando pesquisa de licenças está desabilitada", () => {
    const { quantidade_maxima_de_dias_de_licenca: _quantidade, ...payloadSemQuantidade } = validPayload;

    const result = createFormSchemaCargosBase.safeParse({
      ...payloadSemQuantidade,
      pesquisar_licencas_no_sigpec: false,
    });

    expect(result.success).toBe(true);
  });

  it("exige quantidade maior que zero quando pesquisa de licenças está habilitada", () => {
    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      quantidade_maxima_de_dias_de_licenca: "0",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        message: "A quantidade máxima de dias de licença deve ser maior que 0.",
        path: ["quantidade_maxima_de_dias_de_licenca"],
      }),
    ]);
  });

  it("trata quantidade vazia como zero quando pesquisa de licenças está habilitada", () => {
    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      quantidade_maxima_de_dias_de_licenca: "",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toEqual(
      expect.objectContaining({
        path: ["quantidade_maxima_de_dias_de_licenca"],
      }),
    );
  });

  it("exige data final quando o cargo possui período fechado", () => {
    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      possui_periodo_fechado: true,
      data_fim_periodo: null,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "A data final do período é obrigatória.",
          path: ["data_fim_periodo"],
        }),
      ]),
    );
  });

  it("aceita data final válida quando o cargo possui período fechado", () => {
    const result = createFormSchemaCargosBase.safeParse({
      ...validPayload,
      possui_periodo_fechado: true,
      data_fim_periodo: new Date(2026, 0, 31),
    });

    expect(result.success).toBe(true);
  });

  it("exige campos booleanos", () => {
    const result = createFormSchemaCargosBase.safeParse({
      codigo_cargo: "1",
      grupamento: "DOCENTES",
      descricao_resumida: "Resumo",
      descricao_completa: "Descricao completa",
      descricao_eol: "Descricao EOL",
      situacao_funcional: "ATIVO",
      status: "ATIVO",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ["utilizado_para_funcoes"],
        }),
        expect.objectContaining({
          path: ["pesquisar_licencas_no_sigpec"],
        }),
        expect.objectContaining({
          path: ["permite_substituicao"],
        }),
        expect.objectContaining({
          path: ["possui_periodo_fechado"],
        }),
      ]),
    );
  });
});

describe("editFormSchemaCargosBase", () => {
  it("não exige descricao_eol na edição", () => {
    const { descricao_eol: _descricaoEol, ...payloadSemDescricaoEol } = validPayload;

    expect(editFormSchemaCargosBase.safeParse(payloadSemDescricaoEol).success).toBe(true);
    expect(editFormSchemaCargosBase.safeParse({ ...validPayload, descricao_eol: "" }).success).toBe(true);
  });

  it("mantém descricao_completa obrigatória e limitada a 255 caracteres na edição", () => {
    ["   ", "a".repeat(256)].forEach((descricao_completa) => {
      const result = editFormSchemaCargosBase.safeParse({ ...validPayload, descricao_completa });

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual([
        expect.objectContaining({ path: ["descricao_completa"] }),
      ]);
    });
  });

  it("mantém descricao_resumida obrigatória na edição", () => {
    const result = editFormSchemaCargosBase.safeParse({ ...validPayload, descricao_resumida: "   " });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["descricao_resumida"] }),
    ]);
  });

  it("aplica as regras de licença e de período fechado na edição", () => {
    const result = editFormSchemaCargosBase.safeParse({
      ...validPayload,
      quantidade_maxima_de_dias_de_licenca: "0",
      possui_periodo_fechado: true,
      data_fim_periodo: null,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: ["quantidade_maxima_de_dias_de_licenca"] }),
        expect.objectContaining({ path: ["data_fim_periodo"] }),
      ]),
    );
  });
});

describe("módulo do cargo no formulário", () => {
  const comModulo = (modulo: Partial<createFormSchemaCargosBaseData["modulo"]>) => ({
    ...validPayload,
    modulo: {
      turmas: [faixaVazia],
      turnos_diurnos: [faixaVazia],
      turnos_vespertinos: [faixaVazia],
      turnos_noturnos: [faixaVazia],
      dre: [faixaVazia],
      tipos_unidade_educacional: [{ tipos_ue: [], valor_modulo: "" }],
      ...modulo,
    },
  });

  it.each([
    ["cadastro", createFormSchemaCargosBase],
    ["edição", editFormSchemaCargosBase],
  ])("exige ao menos uma linha preenchida no módulo (%s)", (_contexto, schema) => {
    const result = schema.safeParse(comModulo({}));

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["modulo", "root"],
        message: MSG_MODULO_OBRIGATORIO,
      }),
    ]);
  });

  it("ignora linhas totalmente vazias quando há outra linha preenchida", () => {
    const result = createFormSchemaCargosBase.safeParse(
      comModulo({ tipos_unidade_educacional: [{ tipos_ue: ["EMEF"], valor_modulo: "2" }] }),
    );

    expect(result.success).toBe(true);
  });

  it("aceita zero como valor da faixa", () => {
    const result = createFormSchemaCargosBase.safeParse(
      comModulo({ dre: [{ valor_inicial: "0", valor_final: "0", valor_modulo: "0" }] }),
    );

    expect(result.success).toBe(true);
  });

  it("exige todos os campos de uma faixa preenchida pela metade", () => {
    const result = createFormSchemaCargosBase.safeParse(
      comModulo({ turmas: [{ valor_inicial: "1", valor_final: "", valor_modulo: "" }] }),
    );

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["modulo", "turmas", 0, "valor_final"], message: "Campo obrigatório." }),
      expect.objectContaining({ path: ["modulo", "turmas", 0, "valor_modulo"], message: "Campo obrigatório." }),
    ]);
  });

  it("não aceita \"Até\" menor que \"De\"", () => {
    const result = createFormSchemaCargosBase.safeParse(
      comModulo({ turnos_noturnos: [{ valor_inicial: "10", valor_final: "5", valor_modulo: "1" }] }),
    );

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["modulo", "turnos_noturnos", 0, "valor_final"],
        message: 'O valor "Até" deve ser maior ou igual ao valor "De".',
      }),
    ]);
  });

  it("limita os valores ao máximo aceito pela API", () => {
    const result = createFormSchemaCargosBase.safeParse(
      comModulo({ turmas: [{ valor_inicial: "1", valor_final: String(VALOR_MAXIMO_MODULO + 1), valor_modulo: "1" }] }),
    );

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["modulo", "turmas", 0, "valor_final"],
        message: `O valor deve ser no máximo ${VALOR_MAXIMO_MODULO}.`,
      }),
    ]);
  });

  it("exige tipos de UE e valor na configuração preenchida pela metade", () => {
    const semTipos = createFormSchemaCargosBase.safeParse(
      comModulo({ tipos_unidade_educacional: [{ tipos_ue: [], valor_modulo: "2" }] }),
    );
    const semValor = createFormSchemaCargosBase.safeParse(
      comModulo({ tipos_unidade_educacional: [{ tipos_ue: ["EMEF"], valor_modulo: "" }] }),
    );

    expect(semTipos.error?.issues).toEqual([
      expect.objectContaining({
        path: ["modulo", "tipos_unidade_educacional", 0, "tipos_ue"],
        message: "Selecione ao menos um tipo de UE.",
      }),
    ]);
    expect(semValor.error?.issues).toEqual([
      expect.objectContaining({
        path: ["modulo", "tipos_unidade_educacional", 0, "valor_modulo"],
        message: "Campo obrigatório.",
      }),
    ]);
  });
});
