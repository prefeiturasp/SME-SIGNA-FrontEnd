import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Remetente } from "@/types/gestao";
import { fetchWithClient } from "./http";
import { fetchRemetentesAction } from "./remetentes";

vi.mock("./http", () => ({
  fetchWithClient: vi.fn(),
}));

const remetentes: Remetente[] = [
  {
    id: 1,
    tipo: "CHEFE_GABINETE",
    tipo_display: "Chefe de Gabinete",
    cargo: "Chefe de Gabinete",
    orgao: "Secretaria Municipal de Educação",
    nome_assinante: "Ana Paula de Oliveira",
    criado_em: "2026-12-07T10:00:00Z",
    atualizado_em: "2026-12-07T10:00:00Z",
  },
];

describe("fetchRemetentesAction", () => {
  beforeEach(() => {
    vi.mocked(fetchWithClient).mockReset();
  });

  it("busca os remetentes na API de gestão", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({
      success: true,
      data: remetentes,
    });

    const response = await fetchRemetentesAction();

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/remetentes/",
      {},
      "Erro ao buscar os remetentes"
    );
    expect(response).toEqual({ success: true, data: remetentes });
  });

  it("repassa o erro da busca", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({
      success: false,
      error: "Erro ao buscar os remetentes",
    });

    const response = await fetchRemetentesAction();

    expect(response).toEqual({
      success: false,
      error: "Erro ao buscar os remetentes",
    });
  });
});
