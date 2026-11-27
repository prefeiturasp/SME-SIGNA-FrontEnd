import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { useBuscarTiposUnidadeEducacional } from "./useBuscarTiposUnidadeEducacional";
import { fetchTiposUnidadeEducacionalAction } from "@/actions/cargos-base";

vi.mock("@/actions/cargos-base", () => ({
  fetchTiposUnidadeEducacionalAction: vi.fn(),
}));

const criarWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe("useBuscarTiposUnidadeEducacional", () => {
  it("retorna os tipos de UE da API", async () => {
    vi.mocked(fetchTiposUnidadeEducacionalAction).mockResolvedValueOnce({
      success: true,
      data: [{ codigo: "EMEF", descricao: "EMEF" }],
    });

    const { result } = renderHook(() => useBuscarTiposUnidadeEducacional(), { wrapper: criarWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ codigo: "EMEF", descricao: "EMEF" }]);
  });

  it("expõe o erro quando a API falha", async () => {
    vi.mocked(fetchTiposUnidadeEducacionalAction).mockResolvedValueOnce({
      success: false,
      error: "Erro ao buscar os tipos de unidade educacional",
    });

    const { result } = renderHook(() => useBuscarTiposUnidadeEducacional(), { wrapper: criarWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Erro ao buscar os tipos de unidade educacional");
  });
});
