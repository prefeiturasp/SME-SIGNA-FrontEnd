import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { montarFiltrosUnidades, useVisualizarUnidades } from "./useVisualizarUnidades";
import { fetchUnidadesGestaoAction } from "@/actions/unidades-gestao";

const { notifyErrorMock } = vi.hoisted(() => ({ notifyErrorMock: vi.fn() }));

vi.mock("@/actions/unidades-gestao", () => ({
  fetchUnidadesGestaoAction: vi.fn(),
}));

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ error: notifyErrorMock }),
}));

const pagina = (count: number) => ({ count, next: null, previous: null, results: [] });

describe("montarFiltrosUnidades", () => {
  it("lida com filtros ausentes", () => {
    expect(montarFiltrosUnidades({})).toEqual({
      nome: undefined,
      codigo_hierarquico: undefined,
      codigo_ue: undefined,
      dre: undefined,
      tipo_ue: undefined,
    });
  });
});

describe("useVisualizarUnidades", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetchUnidadesGestaoAction).mockResolvedValue({ success: true, data: pagina(3) });
  });

  it("busca a primeira página ao montar", async () => {
    const { result } = renderHook(() => useVisualizarUnidades());

    await waitFor(() => expect(result.current.resultado).toEqual(pagina(3)));
    expect(fetchUnidadesGestaoAction).toHaveBeenCalledWith(
      { nome: "", codigo_hierarquico: "", codigo_ue: "", dre: "", tipo_ue: "" },
      undefined
    );
    expect(result.current.page).toBe(1);
  });

  it("pesquisa com texto sem espaços nas pontas e DRE/tipo separados por vírgula", async () => {
    const { result } = renderHook(() => useVisualizarUnidades());
    await waitFor(() => expect(result.current.resultado).not.toBeNull());

    act(() => {
      result.current.onSubmitFilterForm({
        nome: "  EMEF  ",
        dre: ["DRE BUTANTA", "DRE PENHA"],
        tipo_ue: ["EMEF"],
      });
    });

    await waitFor(() =>
      expect(fetchUnidadesGestaoAction).toHaveBeenLastCalledWith(
        expect.objectContaining({ nome: "EMEF", dre: "DRE BUTANTA,DRE PENHA", tipo_ue: "EMEF" }),
        1
      )
    );
  });

  it("troca de página mantendo os filtros", async () => {
    const { result } = renderHook(() => useVisualizarUnidades());
    await waitFor(() => expect(result.current.resultado).not.toBeNull());

    act(() => {
      result.current.filterForm.setValue("tipo_ue", ["CEI"]);
      result.current.onPageChange(2);
    });

    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchUnidadesGestaoAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ tipo_ue: "CEI" }),
      2
    );
  });

  it("limpa os filtros e busca novamente", async () => {
    const { result } = renderHook(() => useVisualizarUnidades());
    await waitFor(() => expect(result.current.resultado).not.toBeNull());

    act(() => {
      result.current.filterForm.setValue("nome", "EMEF");
      result.current.handleClear();
    });

    await waitFor(() => expect(fetchUnidadesGestaoAction).toHaveBeenCalledTimes(2));
    expect(result.current.filterForm.getValues("nome")).toBe("");
  });

  it("notifica quando a busca falha", async () => {
    vi.mocked(fetchUnidadesGestaoAction).mockResolvedValue({ success: false, error: "falhou" });

    renderHook(() => useVisualizarUnidades());

    await waitFor(() =>
      expect(notifyErrorMock).toHaveBeenCalledWith({
        title: "Erro ao buscar unidades!",
        clearPrevious: true,
      })
    );
  });
});
