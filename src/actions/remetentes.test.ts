import { beforeEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders } from "axios";
import type { EditarRemetentePayload, Remetente } from "@/types/gestao";
import { fetchWithClient } from "./http";

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: { ...actual.default, patch: vi.fn() },
  };
});
const mockedAxios = vi.mocked(axios, true);

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("./http", () => ({
  fetchWithClient: vi.fn(),
}));

const { cookies } = await import("next/headers");
const {
  editarRemetenteAction,
  fetchHistoricoRemetenteAction,
  fetchRemetenteByIdAction,
  fetchRemetentesAction,
} = await import("./remetentes");

const API_URL = "https://api.example.com";

const mockCookies = (token: string | undefined) => {
  vi.mocked(cookies).mockResolvedValue({
    get: (key: string) => (key === "auth_token" && token ? { value: token } : undefined),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
};

const erroAxios = (status: number, data: unknown, message = "Request failed") =>
  new AxiosError(message, "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

const remetentes: Remetente[] = [
  {
    id: 1,
    tipo: "CHEFE_GABINETE",
    tipo_display: "Chefe de Gabinete",
    cargo: "Chefe de Gabinete",
    orgao: "Secretaria Municipal de Educação",
    nome_assinante: "Ana Paula de Oliveira",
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

describe("fetchRemetenteByIdAction", () => {
  beforeEach(() => {
    vi.mocked(fetchWithClient).mockReset();
  });

  it("busca o remetente pelo id", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({
      success: true,
      data: remetentes[0],
    });

    const response = await fetchRemetenteByIdAction(1);

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/remetentes/1/",
      {},
      "Erro ao buscar o remetente"
    );
    expect(response).toEqual({ success: true, data: remetentes[0] });
  });
});

describe("editarRemetenteAction", () => {
  const payload: EditarRemetentePayload = {
    ...remetentes[0],
    data_inicio: "2026-12-10",
    data_fim: "2026-12-20",
    motivo: 4,
  };

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
    mockedAxios.patch.mockReset();
    mockCookies("token-123");
  });

  it("envia o PATCH com o token e devolve o remetente", async () => {
    mockedAxios.patch.mockResolvedValueOnce({ data: remetentes[0] });

    const response = await editarRemetenteAction(1, payload);

    expect(mockedAxios.patch.mock.calls).toEqual([
      [
        `${API_URL}/gestao/remetentes/1/`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer token-123",
          },
        },
      ],
    ]);
    expect(response).toEqual({ success: true, data: remetentes[0] });
  });

  it("não envia Authorization sem token", async () => {
    mockCookies(undefined);
    mockedAxios.patch.mockResolvedValueOnce({ data: remetentes[0] });

    await editarRemetenteAction(1, payload);

    expect(mockedAxios.patch.mock.calls[0][2]).toEqual({
      headers: { "Content-Type": "application/json" },
    });
  });

  it("devolve os erros de validação por campo no 400", async () => {
    mockedAxios.patch.mockRejectedValueOnce(
      erroAxios(400, {
        data_fim: ["A data final não pode estar no passado."],
        cargo: "Campo obrigatório.",
        outro: [123],
      })
    );

    const response = await editarRemetenteAction(1, payload);

    expect(response).toEqual({
      success: false,
      error: "Request failed",
      errosCampos: {
        data_fim: "A data final não pode estar no passado.",
        cargo: "Campo obrigatório.",
      },
    });
  });

  it("não devolve erros por campo fora do 400", async () => {
    mockedAxios.patch.mockRejectedValueOnce(erroAxios(500, { detail: "x" }, ""));

    const response = await editarRemetenteAction(1, payload);

    expect(response).toEqual({
      success: false,
      error: "Erro ao editar o remetente",
    });
  });

  it("ignora corpo de erro que não é objeto", async () => {
    mockedAxios.patch.mockRejectedValueOnce(erroAxios(400, "erro"));

    const response = await editarRemetenteAction(1, payload);

    expect(response).toEqual({ success: false, error: "Request failed" });
  });
});

describe("fetchHistoricoRemetenteAction", () => {
  beforeEach(() => {
    vi.mocked(fetchWithClient).mockReset();
  });

  it("busca o histórico do remetente pelo id", async () => {
    const historico = [
      {
        data_alteracao: "2026-10-28T13:00:00-03:00",
        alteracao: "Alteração de nome",
        detalhe: "Ana Paula de Oliveira",
        responsavel: "Maria Antônia Herrera",
      },
    ];
    vi.mocked(fetchWithClient).mockResolvedValueOnce({ success: true, data: historico });

    const response = await fetchHistoricoRemetenteAction(3);

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/remetentes/3/historico/",
      {},
      "Erro ao buscar o histórico do remetente"
    );
    expect(response).toEqual({ success: true, data: historico });
  });
});
