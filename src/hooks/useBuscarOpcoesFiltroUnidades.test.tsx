import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useBuscarOpcoesFiltroUnidades } from "./useBuscarOpcoesFiltroUnidades";
import { fetchOpcoesFiltroUnidadesAction } from "@/actions/unidades-gestao";

vi.mock("@/actions/unidades-gestao", () => ({
  fetchOpcoesFiltroUnidadesAction: vi.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("useBuscarOpcoesFiltroUnidades", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna as DREs e os tipos de UE", async () => {
    const opcoes = { dres: ["DRE BUTANTA"], tipos_ue: ["CEI", "EMEF"] };
    vi.mocked(fetchOpcoesFiltroUnidadesAction).mockResolvedValue({ success: true, data: opcoes });

    const { result } = renderHook(() => useBuscarOpcoesFiltroUnidades(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(opcoes));
  });

  it("fica em erro quando a busca falha", async () => {
    vi.mocked(fetchOpcoesFiltroUnidadesAction).mockResolvedValue({ success: false, error: "falhou" });

    const { result } = renderHook(() => useBuscarOpcoesFiltroUnidades(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("falhou");
  });
});
