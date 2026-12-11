import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRemetentes } from "./useRemetentes";
import * as remetentesActions from "@/actions/remetentes";
import type { Remetente } from "@/types/gestao";

const remetentes: Remetente[] = [
  {
    id: 3,
    tipo: "SECRETARIO_MUNICIPAL",
    tipo_display: "Secretário(a) Municipal",
    cargo: "Secretário Municipal de Educação",
    orgao: "",
    nome_assinante: "Mariana Lopes Ferreira",
    descricao_introducao: "",
    setor_responsavel: "",
    cabecalho_laudas: "",
    cabecalho_laudas_2: "",
    cabecalho_folhas_info: "",
    cabecalho_oficios: "",
    rodape_oficios: "",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
];

describe("useRemetentes", () => {
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    vi.restoreAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  it("retorna os remetentes quando a action tem sucesso", async () => {
    vi.spyOn(remetentesActions, "fetchRemetentesAction").mockResolvedValueOnce({
      success: true,
      data: remetentes,
    });

    const { result } = renderHook(() => useRemetentes(), { wrapper });

    await waitFor(() => {
      expect(result.current.data).toEqual(remetentes);
    });
  });

  it("fica em erro quando a action falha", async () => {
    vi.spyOn(remetentesActions, "fetchRemetentesAction").mockResolvedValueOnce({
      success: false,
      error: "Erro ao buscar os remetentes",
    });

    const { result } = renderHook(() => useRemetentes(), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error?.message).toBe("Erro ao buscar os remetentes");
  });
});
