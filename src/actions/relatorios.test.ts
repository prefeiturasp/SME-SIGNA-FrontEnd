import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchCargosRelatorioAction,
  fetchRelatorioAction,
  fetchTitulosProvimentoAction,
} from "./relatorios";
import { fetchWithClient, postWithClient } from "./http";

vi.mock("./http", () => ({
  fetchWithClient: vi.fn(),
  postWithClient: vi.fn(),
}));

describe("actions de relatórios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ["DESIGNACAO", "/designacao/relatorios/designacoes/"],
    ["CESSACAO", "/designacao/relatorios/cessacoes/"],
  ] as const)("fetchRelatorioAction (%s) envia os filtros por POST para %s", async (tipo, endpoint) => {
    const response = { success: true as const, data: [] };
    vi.mocked(postWithClient).mockResolvedValueOnce(response);

    const filtros = { dre: "108100" };
    const result = await fetchRelatorioAction(tipo, filtros);

    expect(postWithClient).toHaveBeenCalledWith(endpoint, filtros, "Erro ao gerar o relatório");
    expect(fetchWithClient).not.toHaveBeenCalled();
    expect(result).toBe(response);
  });

  it("fetchCargosRelatorioAction busca os cargos do relatório", async () => {
    const response = {
      success: true as const,
      data: [{ codigoCargo: 3360, nomeCargo: "Diretor de Escola", ativo: true }],
    };
    vi.mocked(fetchWithClient).mockResolvedValueOnce(response);

    const result = await fetchCargosRelatorioAction();

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/designacao/relatorios/cargos/",
      {},
      "Erro ao buscar os cargos"
    );
    expect(result).toBe(response);
  });

  it("fetchTitulosProvimentoAction busca os títulos sem filtros", async () => {
    const response = { success: true as const, data: [{ value: "1", label: "Pedagogia" }] };
    vi.mocked(fetchWithClient).mockResolvedValueOnce(response);

    const result = await fetchTitulosProvimentoAction();

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/designacao/relatorios/titulos-provimento/",
      {},
      "Erro ao buscar os títulos para provimento do cargo"
    );
    expect(result).toBe(response);
  });
});
