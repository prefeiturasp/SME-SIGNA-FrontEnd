import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAVE_TITULOS_PROVIMENTO, useOpcoesFiltroRelatorio } from "./useOpcoesFiltroRelatorio";
import { getDREs, getUEs } from "@/actions/unidades";
import { getImpedimentosAction } from "@/actions/tipos-impedimentos";
import { fetchCargosRelatorioAction, fetchTitulosProvimentoAction } from "@/actions/relatorios";
import { fetchTiposUnidadeEducacionalAction } from "@/actions/cargos-base";

vi.mock("@/actions/unidades", () => ({ getDREs: vi.fn(), getUEs: vi.fn() }));
vi.mock("@/actions/tipos-impedimentos", () => ({ getImpedimentosAction: vi.fn() }));
vi.mock("@/actions/relatorios", () => ({
  fetchCargosRelatorioAction: vi.fn(),
  fetchTitulosProvimentoAction: vi.fn(),
}));
vi.mock("@/actions/cargos-base", () => ({ fetchTiposUnidadeEducacionalAction: vi.fn() }));

const criarWrapper = (queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe("useOpcoesFiltroRelatorio", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDREs).mockResolvedValue([{ codigoDRE: "108100", siglaDRE: "DRE - BT", nomeDRE: "Butantã" }]);
    vi.mocked(fetchTiposUnidadeEducacionalAction).mockResolvedValue({
      success: true,
      data: [{ codigo: "CEI DIRET", descricao: "CEI DIRET" }],
    });
    vi.mocked(fetchCargosRelatorioAction).mockResolvedValue({
      success: true,
      data: [
        { codigoCargo: 3360, nomeCargo: "Diretor de Escola", ativo: true },
        { codigoCargo: 4000, nomeCargo: "Coordenador de CEU", ativo: false },
        { codigoCargo: 3085, nomeCargo: "Assistente de Diretor de Escola", ativo: true },
      ],
    });
    vi.mocked(getImpedimentosAction).mockResolvedValue({ success: true, data: [{ value: 3, label: "Férias" }] });
    vi.mocked(fetchTitulosProvimentoAction).mockResolvedValue({
      success: true,
      data: [{ value: "PED", label: "Pedagogia" }],
    });
    vi.mocked(getUEs).mockImplementation(async (dre: string) =>
      dre === "108100"
        ? [
            { codigoEscola: "2", siglaTipoEscola: "EMEF", nomeEscola: "BRASIL-JAPÃO" },
            { codigoEscola: "1", siglaTipoEscola: "EMEF", nomeEscola: "ALÍPIO CORRÊA NETO, PROF." },
          ]
        : [{ codigoEscola: "2", siglaTipoEscola: "EMEF", nomeEscola: "BRASIL-JAPÃO" }]
    );
  });

  it("mapeia as opções vindas das APIs", async () => {
    const { result } = renderHook(() => useOpcoesFiltroRelatorio([]), { wrapper: criarWrapper() });

    await waitFor(() => expect(result.current.opcoesImpedimento).toHaveLength(1));

    expect(getDREs).toHaveBeenCalledWith("designacao");
    expect(result.current.opcoesDre).toEqual([
      { value: "108100", label: "DRE - BT - Butantã", tagLabel: "DRE - BT" },
    ]);
    expect(result.current.opcoesTipoUnidade).toEqual([{ value: "CEI DIRET", label: "CEI DIRET" }]);
    expect(result.current.opcoesImpedimento).toEqual([{ value: "3", label: "Férias" }]);
    await waitFor(() => expect(result.current.carregando.cargo).toBe(false));
    expect(result.current.opcoesCargo).toEqual([
      { value: "3085", label: "Assistente de Diretor de Escola" },
      { value: "4000", label: "Coordenador de CEU", disabled: true },
      { value: "3360", label: "Diretor de Escola" },
    ]);
    expect(result.current.opcoesUe).toEqual([]);
    expect(getUEs).not.toHaveBeenCalled();
  });

  it("junta as unidades das DREs selecionadas, sem repetição e em ordem alfabética", async () => {
    const { result } = renderHook(() => useOpcoesFiltroRelatorio(["108100", "108200"]), {
      wrapper: criarWrapper(),
    });

    await waitFor(() => expect(result.current.carregando.ue).toBe(false));

    expect(getUEs).toHaveBeenCalledWith("108100");
    expect(getUEs).toHaveBeenCalledWith("108200");
    expect(result.current.opcoesUe).toEqual([
      { value: "1", label: "EMEF ALÍPIO CORRÊA NETO, PROF." },
      { value: "2", label: "EMEF BRASIL-JAPÃO" },
    ]);
  });

  it("não busca os títulos para provimento, que a aplicação ainda não tem", async () => {
    const { result } = renderHook(() => useOpcoesFiltroRelatorio([]), { wrapper: criarWrapper() });

    await waitFor(() => expect(result.current.carregando.impedimento).toBe(false));
    expect(fetchTitulosProvimentoAction).not.toHaveBeenCalled();
    expect(result.current.carregando.titulo).toBe(false);
    expect(result.current.opcoesTitulo).toEqual([]);
  });

  it("retorna lista vazia quando os impedimentos falham", async () => {
    vi.mocked(getImpedimentosAction).mockResolvedValue({ success: false, error: "Erro" });

    const { result } = renderHook(() => useOpcoesFiltroRelatorio([]), { wrapper: criarWrapper() });

    await waitFor(() => expect(result.current.carregando.impedimento).toBe(false));
    expect(result.current.opcoesImpedimento).toEqual([]);
  });

  // Os títulos estão com `enabled: false` até o backend ter o endpoint; a query
  // é disparada manualmente para validar a busca que será usada ao habilitar.
  const buscarTitulos = async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    renderHook(() => useOpcoesFiltroRelatorio([]), { wrapper: criarWrapper(queryClient) });
    const query = queryClient.getQueryCache().find({ queryKey: [CHAVE_TITULOS_PROVIMENTO] })!;
    return query.fetch();
  };

  it("busca os títulos para provimento quando a query é disparada", async () => {
    await expect(buscarTitulos()).resolves.toEqual([{ value: "PED", label: "Pedagogia" }]);
    expect(fetchTitulosProvimentoAction).toHaveBeenCalled();
  });

  it("falha a busca dos títulos quando a action retorna erro", async () => {
    vi.mocked(fetchTitulosProvimentoAction).mockResolvedValue({ success: false, error: "Sem endpoint" });

    await expect(buscarTitulos()).rejects.toThrow("Sem endpoint");
  });
});
