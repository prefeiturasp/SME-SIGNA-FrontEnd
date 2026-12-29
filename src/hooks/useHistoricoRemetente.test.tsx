import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useHistoricoRemetente } from "./useHistoricoRemetente";
import { fetchHistoricoRemetenteAction } from "@/actions/remetentes";

vi.mock("@/actions/remetentes", () => ({ fetchHistoricoRemetenteAction: vi.fn() }));

let queryClient: QueryClient;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const HISTORICO = [
  {
    data_alteracao: "2026-10-28T13:00:00-03:00",
    alteracao: "Alteração de nome",
    detalhe: "Ana Paula de Oliveira",
    responsavel: "Maria Antônia Herrera",
  },
];

describe("useHistoricoRemetente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it("não busca com o painel fechado", () => {
    renderHook(() => useHistoricoRemetente(1, false), { wrapper });

    expect(fetchHistoricoRemetenteAction).not.toHaveBeenCalled();
  });

  it("não busca sem id", () => {
    renderHook(() => useHistoricoRemetente(null, true), { wrapper });

    expect(fetchHistoricoRemetenteAction).not.toHaveBeenCalled();
  });

  it("com o painel aberto, busca o histórico do remetente", async () => {
    vi.mocked(fetchHistoricoRemetenteAction).mockResolvedValue({ success: true, data: HISTORICO });

    const { result } = renderHook(() => useHistoricoRemetente(1, true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchHistoricoRemetenteAction).toHaveBeenCalledWith(1);
    expect(result.current.data).toEqual(HISTORICO);
  });

  it("falha da API vira erro da consulta", async () => {
    vi.mocked(fetchHistoricoRemetenteAction).mockResolvedValue({
      success: false,
      error: "Erro ao buscar o histórico do remetente",
    });

    const { result } = renderHook(() => useHistoricoRemetente(1, true), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Erro ao buscar o histórico do remetente");
  });
});
