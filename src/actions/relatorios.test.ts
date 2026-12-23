import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRelatorioAction, fetchTitulosProvimentoAction } from "./relatorios";
import { fetchWithClient } from "./http";

vi.mock("./http", () => ({
  fetchWithClient: vi.fn(),
}));

describe("actions de relatórios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ["DESIGNACAO", "/designacao/relatorios/designacoes/"],
    ["CESSACAO", "/designacao/relatorios/cessacoes/"],
  ] as const)("fetchRelatorioAction (%s) chama %s com os filtros", async (tipo, endpoint) => {
    const response = { success: true as const, data: [] };
    vi.mocked(fetchWithClient).mockResolvedValueOnce(response);

    const filtros = { dre: "108100" };
    const result = await fetchRelatorioAction(tipo, filtros);

    expect(fetchWithClient).toHaveBeenCalledWith(endpoint, filtros, "Erro ao gerar o relatório");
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
