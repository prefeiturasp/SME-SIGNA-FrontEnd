import { describe, expect, it } from "vitest";
import { StatusAtosAdministrativos } from "@/types/designacao";
import {
  ANO_INICIAL_PORTARIA,
  FILTROS_RELATORIO_PADRAO,
  colunasDoTipo,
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
  it("habilita só com apenas 'Publicado' selecionado", () => {
    expect(periodoDesabilitado([StatusAtosAdministrativos.PUBLICADO])).toBe(false);
  });

  it("desabilita sem situação, com 'Aguardando publicação' ou com as duas", () => {
    expect(periodoDesabilitado([])).toBe(true);
    expect(periodoDesabilitado(undefined)).toBe(true);
    expect(periodoDesabilitado([StatusAtosAdministrativos.NAO_PUBLICADO])).toBe(true);
    expect(
      periodoDesabilitado([StatusAtosAdministrativos.PUBLICADO, StatusAtosAdministrativos.NAO_PUBLICADO])
    ).toBe(true);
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

  it("descarta o período quando a situação não é apenas 'Publicado'", () => {
    const periodo = { from: new Date(2026, 0, 5) };

    expect(
      montarParamsRelatorio({
        ...FILTROS_RELATORIO_PADRAO,
        status_publicacao: [StatusAtosAdministrativos.NAO_PUBLICADO],
        periodo,
      })
    ).toEqual({ situacao_doc: "NAO_PUBLICADO" });
    expect(
      montarParamsRelatorio({
        ...FILTROS_RELATORIO_PADRAO,
        status_publicacao: [StatusAtosAdministrativos.PUBLICADO, StatusAtosAdministrativos.NAO_PUBLICADO],
        periodo,
      })
    ).toEqual({ situacao_doc: "PUBLICADO,NAO_PUBLICADO" });
    expect(montarParamsRelatorio({ ...FILTROS_RELATORIO_PADRAO, periodo })).toEqual({});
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
