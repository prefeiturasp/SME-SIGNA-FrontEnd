import { describe, expect, it } from "vitest";
import {
  dadosUnidadeDoEol,
  deduzirArtigo,
  normalizarTexto,
  rotuloDreEol,
  rotuloUeEol,
  valorCadastradoEquivalente,
} from "./unidadeEol";

const dre = { codigoDRE: "108100", nomeDRE: "DIRETORIA REGIONAL DE EDUCACAO BUTANTA", siglaDRE: "DRE - BT" };

describe("unidadeEol", () => {
  it("normaliza acentos, caixa e espaços", () => {
    expect(normalizarTexto("  Diretoria   Regional de Educação  Butantã ")).toBe(
      "diretoria regional de educacao butanta"
    );
  });

  it("usa o valor cadastrado equivalente ou o do EOL sem espaços repetidos", () => {
    const cadastrados = ["Diretoria Regional de Educação Butantã"];

    expect(valorCadastradoEquivalente("DIRETORIA REGIONAL DE EDUCACAO BUTANTA", cadastrados)).toBe(
      "Diretoria Regional de Educação Butantã"
    );
    expect(valorCadastradoEquivalente("  DRE   NOVA ", cadastrados)).toBe("DRE NOVA");
    expect(valorCadastradoEquivalente("DRE NOVA")).toBe("DRE NOVA");
  });

  it.each([
    ["EMEF", "a"],
    ["emei", "a"],
    ["EMEF   ", "a"],
    ["CEI DIRET", "o"],
    ["CEU EMEF", "o"],
    ["", "o"],
  ])("deduz o artigo de %s como %s", (tipo, artigo) => {
    expect(deduzirArtigo(tipo)).toBe(artigo);
  });

  it("monta os rótulos das opções", () => {
    expect(rotuloDreEol(dre)).toBe("DRE - BT - DIRETORIA REGIONAL DE EDUCACAO BUTANTA");
    expect(rotuloUeEol({ codigoEscola: "1", nomeEscola: "PROF  JOAO ", siglaTipoEscola: "EMEF  " })).toBe(
      "EMEF - PROF JOAO"
    );
  });

  it("monta os dados do cadastro com o tipo antes do nome", () => {
    const ue = { codigoEscola: " 090450 ", nomeEscola: "PROF JOAO", siglaTipoEscola: "emef  " };

    expect(
      dadosUnidadeDoEol(dre, ue, { dres: ["Diretoria Regional de Educação Butantã"], tipos_ue: ["EMEF"] })
    ).toEqual({
      nome: "EMEF PROF JOAO",
      dre: "Diretoria Regional de Educação Butantã",
      tipo_ue: "EMEF",
      codigo_ue: "090450",
      artigo: "a",
    });
  });

  it("não repete o tipo quando o nome já começa com ele e funciona sem opções", () => {
    const ue = { codigoEscola: "1", nomeEscola: "CEI DIRET JARDIM", siglaTipoEscola: "CEI DIRET" };

    expect(dadosUnidadeDoEol(dre, ue)).toEqual({
      nome: "CEI DIRET JARDIM",
      dre: "DIRETORIA REGIONAL DE EDUCACAO BUTANTA",
      tipo_ue: "CEI DIRET",
      codigo_ue: "1",
      artigo: "o",
    });
  });
});
