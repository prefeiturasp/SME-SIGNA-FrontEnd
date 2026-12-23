import { describe, expect, it } from "vitest";
import FormSchemaUnidade from "./FormSchemaUnidade";

const valido = {
  nome: "  EMEF   Teste ",
  codigo_hierarquico: "123456789012345",
  dre: "DRE BUTANTA",
  tipo_ue: "EMEF",
  codigo_ue: "090450X",
  distrito: "",
  artigo: "a",
  observacoes: "",
  codigo_hierarquico_ate_2018: "",
};

const mensagensDe = (dados: Record<string, unknown>) => {
  const resultado = FormSchemaUnidade.safeParse(dados);
  if (resultado.success) return {};
  const mensagens: Record<string, string> = {};
  for (const issue of resultado.error.issues) {
    mensagens[String(issue.path[0])] ??= issue.message;
  }
  return mensagens;
};

describe("FormSchemaUnidade", () => {
  it("aceita uma unidade válida e remove espaços nas pontas", () => {
    const resultado = FormSchemaUnidade.safeParse(valido);

    expect(resultado.success).toBe(true);
    expect(resultado.data?.nome).toBe("EMEF   Teste");
  });

  it("aceita código da UE vazio", () => {
    expect(FormSchemaUnidade.safeParse({ ...valido, codigo_ue: "" }).success).toBe(true);
  });

  it("exige os campos obrigatórios", () => {
    expect(
      mensagensDe({ ...valido, nome: " ", dre: "", tipo_ue: "", codigo_hierarquico: "", artigo: "" })
    ).toEqual({
      nome: "Campo obrigatório.",
      dre: "Campo obrigatório.",
      tipo_ue: "Campo obrigatório.",
      codigo_hierarquico: "Campo obrigatório.",
      artigo: "Campo obrigatório.",
    });
  });

  it("exige EH com 15 dígitos", () => {
    expect(mensagensDe({ ...valido, codigo_hierarquico: "12345" })).toEqual({
      codigo_hierarquico: "O código hierárquico (EH) deve ter 15 dígitos.",
    });
    expect(mensagensDe({ ...valido, codigo_hierarquico: "12345678901234a" })).toEqual({
      codigo_hierarquico: "O código hierárquico (EH) deve ter 15 dígitos.",
    });
  });

  it("rejeita código da UE fora do formato", () => {
    expect(mensagensDe({ ...valido, codigo_ue: "12A3" })).toEqual({
      codigo_ue: "O código da UE deve ter apenas dígitos, opcionalmente com X no fim.",
    });
  });

  it("rejeita vírgula em DRE e tipo de UE", () => {
    expect(mensagensDe({ ...valido, dre: "DRE X, Y", tipo_ue: "CEU,EMEF" })).toEqual({
      dre: "Não use vírgula neste campo.",
      tipo_ue: "Não use vírgula neste campo.",
    });
  });

  it("limita o tamanho dos campos", () => {
    expect(
      mensagensDe({
        ...valido,
        tipo_ue: "x".repeat(21),
        distrito: "x".repeat(101),
        codigo_hierarquico_ate_2018: "x".repeat(51),
      })
    ).toEqual({
      tipo_ue: "Máximo de 20 caracteres.",
      distrito: "Máximo de 100 caracteres.",
      codigo_hierarquico_ate_2018: "Máximo de 50 caracteres.",
    });
  });
});
