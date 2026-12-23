import { describe, expect, it } from "vitest";
import { StatusAtosAdministrativos } from "@/types/designacao";
import {
  ANO_INICIAL_PORTARIA,
  COLUNAS_RELATORIO_PADRAO,
  FILTROS_RELATORIO_PADRAO,
  alternarColuna,
  colunasDoTipo,
  colunasObrigatoriasDoTipo,
  colunasOpcionaisDoTipo,
  configuracoesIguais,
  endpointRelatorio,
  gerarAnosPortaria,
  montarParamsRelatorio,
  periodoDesabilitado,
  possuiFiltros,
} from "./relatorio";

describe("gerarAnosPortaria", () => {
  it("lista do ano atual até o ano inicial, em ordem decrescente", () => {
    const anos = gerarAnosPortaria(2026);
    expect(anos[0]).toEqual({ value: "2026", label: "2026" });
    expect(anos.at(-1)).toEqual({ value: String(ANO_INICIAL_PORTARIA), label: String(ANO_INICIAL_PORTARIA) });
    expect(anos).toHaveLength(2026 - ANO_INICIAL_PORTARIA + 1);
  });

  it("retorna lista vazia para ano anterior ao inicial", () => {
    expect(gerarAnosPortaria(ANO_INICIAL_PORTARIA - 1)).toEqual([]);
  });
});

describe("periodoDesabilitado", () => {
  it("desabilita quando 'Aguardando publicação' está selecionado", () => {
    expect(periodoDesabilitado([StatusAtosAdministrativos.NAO_PUBLICADO])).toBe(true);
    expect(
      periodoDesabilitado([StatusAtosAdministrativos.PUBLICADO, StatusAtosAdministrativos.NAO_PUBLICADO])
    ).toBe(true);
  });

  it("mantém habilitado nos demais casos", () => {
    expect(periodoDesabilitado([StatusAtosAdministrativos.PUBLICADO])).toBe(false);
    expect(periodoDesabilitado([])).toBe(false);
    expect(periodoDesabilitado(undefined)).toBe(false);
  });
});

describe("possuiFiltros", () => {
  it("ignora o tipo de consulta", () => {
    expect(possuiFiltros(FILTROS_RELATORIO_PADRAO)).toBe(false);
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, tipo: "CESSACAO" })).toBe(false);
  });

  it("considera listas, textos e período preenchidos", () => {
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, codigos_dre: ["108100"] })).toBe(true);
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Maria" })).toBe(true);
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "   " })).toBe(false);
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, periodo: { from: new Date(2026, 0, 1) } })).toBe(true);
    expect(possuiFiltros({ ...FILTROS_RELATORIO_PADRAO, periodo: {} })).toBe(false);
  });
});

describe("montarParamsRelatorio", () => {
  it("não envia nada quando nenhum filtro foi preenchido", () => {
    expect(montarParamsRelatorio(FILTROS_RELATORIO_PADRAO)).toEqual({});
  });

  it("usa os nomes de parâmetro do backend, junta listas por vírgula e apara textos", () => {
    const params = montarParamsRelatorio({
      ...FILTROS_RELATORIO_PADRAO,
      codigos_dre: ["108100", "108200"],
      tipos_unidade: ["CEI DIRET"],
      codigos_ue: ["094765"],
      nome_titular: "  João  ",
      rf_titular: "1234567",
      cargos: ["3360", "3085"],
      status_publicacao: [StatusAtosAdministrativos.PUBLICADO],
      numero_portaria: "12",
      anos_portaria: ["2026"],
      tipos_impedimento: ["3"],
      titulos: ["PED"],
      periodo: { from: new Date(2026, 0, 5), to: new Date(2026, 1, 10) },
    });

    expect(params).toEqual({
      dre: "108100,108200",
      tipo_unidade: "CEI DIRET",
      ue: "094765",
      nome_titular: "João",
      rf_titular: "1234567",
      cargo: "3360,3085",
      situacao_doc: "PUBLICADO",
      numero_portaria: "12",
      ano_portaria: "2026",
      tipo_impedimento: "3",
      titulo: "PED",
      periodo_inicio: "2026-01-05",
      periodo_fim: "2026-02-10",
    });
  });

  it("envia cessação por remoção só na consulta de cessação", () => {
    const filtros = { ...FILTROS_RELATORIO_PADRAO, cessacao_por_remocao: ["MARCADOS", "NAO_MARCADOS"] };

    expect(montarParamsRelatorio({ ...filtros, tipo: "CESSACAO" })).toEqual({
      cessacao_por_remocao: "MARCADOS,NAO_MARCADOS",
    });
    expect(montarParamsRelatorio(filtros)).toEqual({});
  });

  it("descarta o período quando 'Aguardando publicação' está selecionado", () => {
    const params = montarParamsRelatorio({
      ...FILTROS_RELATORIO_PADRAO,
      status_publicacao: [StatusAtosAdministrativos.NAO_PUBLICADO],
      periodo: { from: new Date(2026, 0, 5) },
    });

    expect(params).toEqual({ situacao_doc: "NAO_PUBLICADO" });
  });
});

describe("endpointRelatorio", () => {
  it("escolhe o endpoint pelo tipo de consulta", () => {
    expect(endpointRelatorio("DESIGNACAO")).toBe("/designacao/relatorios/designacoes/");
    expect(endpointRelatorio("CESSACAO")).toBe("/designacao/relatorios/cessacoes/");
  });
});

describe("colunasDoTipo", () => {
  it("inclui as colunas de cessação só no relatório de cessações", () => {
    const designacao = colunasDoTipo("DESIGNACAO").map(({ key }) => key);
    const cessacao = colunasDoTipo("CESSACAO").map(({ key }) => key);

    expect(designacao).not.toContain("data_cessacao");
    expect(designacao).not.toContain("remocao");
    expect(cessacao).toEqual(expect.arrayContaining(["data_cessacao", "remocao"]));
  });
});

describe("colunas obrigatórias e opcionais", () => {
  it("separa as opcionais e deixa o padrão só com as obrigatórias", () => {
    const opcionais = colunasOpcionaisDoTipo("CESSACAO").map(({ key }) => key);
    const obrigatorias = colunasObrigatoriasDoTipo("CESSACAO").map(({ key }) => key);

    expect(opcionais).toEqual(["remocao", "tipo_impedimento", "provimento_cargo"]);
    expect(obrigatorias).not.toEqual(expect.arrayContaining(opcionais));
    expect(colunasOpcionaisDoTipo("DESIGNACAO").map(({ key }) => key)).not.toContain("remocao");
    expect(COLUNAS_RELATORIO_PADRAO).toEqual(colunasObrigatoriasDoTipo("CESSACAO").map(({ key }) => key));
  });
});

describe("configuracoesIguais", () => {
  it("ignora a ordem das colunas e compara o agrupamento", () => {
    expect(
      configuracoesIguais({ colunas: ["dre", "cargo"], agruparPor: null }, { colunas: ["cargo", "dre"], agruparPor: null })
    ).toBe(true);
    expect(
      configuracoesIguais({ colunas: ["dre"], agruparPor: "dre" }, { colunas: ["dre"], agruparPor: null })
    ).toBe(false);
    expect(configuracoesIguais({ colunas: ["dre"], agruparPor: null }, { colunas: ["dre", "cargo"], agruparPor: null })).toBe(
      false
    );
  });
});

describe("alternarColuna", () => {
  it("adiciona sem duplicar e remove a coluna", () => {
    expect(alternarColuna(["dre"], "cargo", true)).toEqual(["dre", "cargo"]);
    expect(alternarColuna(["dre", "cargo"], "cargo", true)).toEqual(["dre", "cargo"]);
    expect(alternarColuna(["dre", "cargo"], "dre", false)).toEqual(["cargo"]);
  });
});
