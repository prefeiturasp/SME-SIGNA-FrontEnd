import { describe, expect, it } from "vitest";
import FormSchemaRemetente, { type FormSchemaRemetenteData } from "./FormSchemaRemetente";

const validos: FormSchemaRemetenteData = {
  periodo: null,
  motivo: null,
  nome_assinante: "Ana Paula de Oliveira",
  cargo: "Chefe de Gabinete",
  orgao: "",
  descricao_introducao: "",
  setor_responsavel: "",
  cabecalho_laudas: "",
  cabecalho_laudas_2: "",
  cabecalho_folhas_info: "",
  cabecalho_oficios: "",
  rodape_oficios: "",
};

const hoje = new Date();
const emDias = (dias: number) =>
  new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias);

const mensagens = (dados: Partial<FormSchemaRemetenteData>) => {
  const resultado = FormSchemaRemetente.safeParse({ ...validos, ...dados });
  return resultado.success ? [] : resultado.error.issues.map((i) => i.message);
};

describe("FormSchemaRemetente", () => {
  it("aceita o formulário sem período (tempo indeterminado)", () => {
    expect(mensagens({})).toEqual([]);
    expect(mensagens({ periodo: {} })).toEqual([]);
  });

  it("remove espaços nas pontas", () => {
    const dados = FormSchemaRemetente.parse({ ...validos, cargo: "  Cargo  " });
    expect(dados.cargo).toBe("Cargo");
  });

  it.each(["nome_assinante", "cargo"] as const)("%s é obrigatório", (campo) => {
    expect(mensagens({ [campo]: "   " })).toEqual(["Campo obrigatório."]);
  });

  it("limita os campos de linha única a 255 caracteres", () => {
    expect(mensagens({ orgao: "a".repeat(256) })).toEqual(["Máximo de 255 caracteres."]);
  });

  it("aceita período de hoje em diante", () => {
    expect(mensagens({ periodo: { from: hoje, to: hoje } })).toEqual([]);
    expect(mensagens({ periodo: { from: emDias(-3), to: emDias(5) } })).toEqual([]);
  });

  it("exige as duas datas do período", () => {
    const msg = "Informe a data inicial e a data final do período de vigência.";
    expect(mensagens({ periodo: { from: hoje } })).toEqual([msg]);
    expect(mensagens({ periodo: { to: hoje } })).toEqual([msg]);
  });

  it("não aceita data final no passado", () => {
    expect(mensagens({ periodo: { from: emDias(-5), to: emDias(-1) } })).toEqual([
      "A data final não pode estar no passado.",
    ]);
  });

  it("aceita motivo junto com o período", () => {
    expect(mensagens({ periodo: { from: hoje, to: emDias(5) }, motivo: "4" })).toEqual([]);
  });

  it("não aceita motivo sem período", () => {
    expect(mensagens({ motivo: "4" })).toEqual(["Informe o período de vigência do motivo."]);
    expect(mensagens({ periodo: {}, motivo: "4" })).toEqual([
      "Informe o período de vigência do motivo.",
    ]);
  });

  it("aceita o formulário sem motivo", () => {
    expect(mensagens({ periodo: { from: hoje, to: emDias(5) }, motivo: null })).toEqual([]);
  });
});
