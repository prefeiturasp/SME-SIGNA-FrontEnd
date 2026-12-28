import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRelatorios } from "./useRelatorios";
import { fetchRelatorioAction } from "@/actions/relatorios";
import { exportarRelatorio } from "@/utils/export/exportarRelatorio";
import { FILTROS_RELATORIO_PADRAO } from "@/utils/relatorios/relatorio";
import { RelatorioRegistro } from "@/types/relatorio";

const { successMock, errorMock } = vi.hoisted(() => ({ successMock: vi.fn(), errorMock: vi.fn() }));

vi.mock("@/actions/relatorios", () => ({ fetchRelatorioAction: vi.fn() }));
vi.mock("@/utils/export/exportarRelatorio", () => ({ exportarRelatorio: vi.fn() }));
vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ success: successMock, error: errorMock }),
}));

const registros = [{ id: 1, dre: "DRE BT" }] as RelatorioRegistro[];

describe("useRelatorios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("começa sem relatório gerado", () => {
    const { result } = renderHook(() => useRelatorios());

    expect(result.current.resultado).toBeNull();
    expect(result.current.relatorioGerado).toBe(false);
    expect(result.current.filterForm.getValues("tipo")).toBe("DESIGNACAO");
  });

  it("gera o relatório com os parâmetros montados a partir do formulário", async () => {
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: true, data: registros });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.onSubmitFilterForm({ ...FILTROS_RELATORIO_PADRAO, codigos_dre: ["1", "2"] });
    });

    await waitFor(() => expect(result.current.resultado).toEqual(registros));
    expect(fetchRelatorioAction).toHaveBeenCalledWith("DESIGNACAO", { dre: "1,2" });
    expect(result.current.tipoGerado).toBe("DESIGNACAO");
    expect(result.current.relatorioGerado).toBe(true);
  });

  it("notifica erro quando a geração falha", async () => {
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: false, error: "Falhou" });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.onSubmitFilterForm({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Ana" });
    });

    await waitFor(() =>
      expect(errorMock).toHaveBeenCalledWith({ title: "Erro ao gerar relatório", description: "Falhou" })
    );
    expect(result.current.resultado).toBeNull();
  });

  it("exporta com os filtros do relatório gerado e as colunas visíveis", async () => {
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: true, data: registros });
    vi.mocked(exportarRelatorio).mockResolvedValueOnce({ success: true });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.onSubmitFilterForm({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Ana" });
    });
    await waitFor(() => expect(result.current.relatorioGerado).toBe(true));

    act(() => {
      // Colunas exclusivas de cessação não vão na exportação de designações.
      result.current.setColunasVisiveis(["dre", "nome_titular", "remocao"]);
      // Alterar o formulário depois de gerar não muda o que será exportado.
      result.current.filterForm.setValue("nome_titular", "Outro");
    });

    await act(async () => {
      await result.current.handleExportar();
    });

    expect(exportarRelatorio).toHaveBeenCalledWith({
      tipo: "DESIGNACAO",
      nome_titular: "Ana",
      colunas: ["dre", "nome_titular"],
    });
    expect(successMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "O relatório foi baixado.",
    });
  });

  it("não exporta sem relatório gerado", async () => {
    const { result } = renderHook(() => useRelatorios());

    await act(async () => {
      await result.current.handleExportar();
    });

    expect(exportarRelatorio).not.toHaveBeenCalled();
  });

  it("notifica erro na exportação com a mensagem do layout", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: true, data: registros });
    vi.mocked(exportarRelatorio).mockResolvedValueOnce({ success: false, error: "Erro no Excel" });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.onSubmitFilterForm({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Ana" });
    });
    await waitFor(() => expect(result.current.relatorioGerado).toBe(true));

    await act(async () => {
      await result.current.handleExportar();
    });

    expect(errorMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Não conseguimos baixar o relatório. Por favor, tente novamente.",
    });
  });

  it("limpar filtros mantém o tipo de consulta e descarta o resultado", async () => {
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: true, data: registros });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.handleTrocarTipo("CESSACAO");
      result.current.filterForm.setValue("nome_titular", "Ana");
    });
    act(() => {
      result.current.onSubmitFilterForm(result.current.filterForm.getValues());
    });
    await waitFor(() => expect(result.current.relatorioGerado).toBe(true));

    act(() => result.current.handleClear());

    expect(result.current.filterForm.getValues("tipo")).toBe("CESSACAO");
    expect(result.current.filterForm.getValues("nome_titular")).toBe("");
    expect(result.current.resultado).toBeNull();
  });

  it("trocar o tipo de consulta limpa os filtros", () => {
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.handleTrocarTipo("CESSACAO");
      result.current.filterForm.setValue("cessacao_por_remocao", ["MARCADOS"]);
      result.current.filterForm.setValue("nome_titular", "Ana");
      result.current.filterForm.setValue("periodo", { from: new Date(2026, 0, 1) });
    });
    act(() => result.current.handleTrocarTipo("DESIGNACAO"));

    expect(result.current.filterForm.getValues()).toEqual({
      ...FILTROS_RELATORIO_PADRAO,
      tipo: "DESIGNACAO",
    });
  });

  it("trocar o tipo de consulta descarta o resultado", async () => {
    vi.mocked(fetchRelatorioAction).mockResolvedValueOnce({ success: true, data: registros });
    const { result } = renderHook(() => useRelatorios());

    act(() => {
      result.current.onSubmitFilterForm({ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Ana" });
    });
    await waitFor(() => expect(result.current.relatorioGerado).toBe(true));

    act(() => result.current.handleTrocarTipo("CESSACAO"));

    expect(result.current.resultado).toBeNull();
    expect(result.current.filterForm.getValues("tipo")).toBe("CESSACAO");
  });
});
