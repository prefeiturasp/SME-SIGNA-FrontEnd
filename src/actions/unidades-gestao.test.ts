import { beforeEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders } from "axios";
import { fetchWithClient } from "./http";
import type { UnidadeGestaoCampos } from "@/types/gestao";

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: { ...actual.default, post: vi.fn(), patch: vi.fn() },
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
  criarUnidadeGestaoAction,
  editarUnidadeGestaoAction,
  fetchOpcoesFiltroUnidadesAction,
  fetchUnidadeGestaoByIdAction,
  fetchUnidadesGestaoAction,
} = await import("./unidades-gestao");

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

const payload: UnidadeGestaoCampos = {
  nome: "EMEF Teste",
  codigo_hierarquico: "123456789012345",
  dre: "DRE BUTANTA",
  tipo_ue: "EMEF",
  codigo_ue: "090450",
  distrito: "BUTANTA",
  artigo: "a",
  observacoes: "",
  codigo_hierarquico_ate_2018: "",
};

describe("actions/unidades-gestao", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = API_URL;
    mockCookies("token-123");
  });

  it("busca a listagem com filtros e página", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({ success: true, data: { count: 0 } });

    await fetchUnidadesGestaoAction({ nome: "EMEF" }, 3);

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/unidades/",
      { nome: "EMEF", page: 3 },
      "Erro ao buscar as unidades"
    );
  });

  it("usa a página 1 por padrão", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({ success: true, data: { count: 0 } });

    await fetchUnidadesGestaoAction({});

    expect(vi.mocked(fetchWithClient).mock.calls[0][1]).toEqual({ page: 1 });
  });

  it("busca as opções de filtro", async () => {
    const opcoes = { dres: ["DRE BUTANTA"], tipos_ue: ["EMEF"] };
    vi.mocked(fetchWithClient).mockResolvedValueOnce({ success: true, data: opcoes });

    const response = await fetchOpcoesFiltroUnidadesAction();

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/unidades/opcoes-filtro/",
      {},
      "Erro ao buscar as opções de filtro das unidades"
    );
    expect(response).toEqual({ success: true, data: opcoes });
  });

  it("busca a unidade pelo id", async () => {
    vi.mocked(fetchWithClient).mockResolvedValueOnce({ success: true, data: { id: 7 } });

    const response = await fetchUnidadeGestaoByIdAction(7);

    expect(fetchWithClient).toHaveBeenCalledWith(
      "/gestao/unidades/7/",
      {},
      "Erro ao buscar a unidade"
    );
    expect(response).toEqual({ success: true, data: { id: 7 } });
  });

  it("cadastra a unidade com o token", async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 1 } });

    const response = await criarUnidadeGestaoAction(payload);

    expect(mockedAxios.post.mock.calls).toEqual([
      [
        `${API_URL}/gestao/unidades/`,
        payload,
        { headers: { "Content-Type": "application/json", Authorization: "Bearer token-123" } },
      ],
    ]);
    expect(response).toEqual({ success: true, data: { id: 1 } });
  });

  it("edita a unidade via PATCH e não envia Authorization sem token", async () => {
    mockCookies(undefined);
    mockedAxios.patch.mockResolvedValueOnce({ data: { id: 5 } });

    const response = await editarUnidadeGestaoAction(5, { nome: "Novo" });

    expect(mockedAxios.patch.mock.calls).toEqual([
      [
        `${API_URL}/gestao/unidades/5/`,
        { nome: "Novo" },
        { headers: { "Content-Type": "application/json" } },
      ],
    ]);
    expect(response).toEqual({ success: true, data: { id: 5 } });
  });

  it("devolve os erros de validação por campo no 400", async () => {
    mockedAxios.post.mockRejectedValueOnce(
      erroAxios(400, {
        codigo_hierarquico: ["Já existe uma unidade com este código hierárquico (EH)."],
        codigo_ue: ["Já existe uma unidade com este código da UE."],
        non_field_errors: ["ignorado"],
      })
    );

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({
      success: false,
      error: "Já existe uma unidade com este código hierárquico (EH).",
      errosCampos: {
        codigo_hierarquico: "Já existe uma unidade com este código hierárquico (EH).",
        codigo_ue: "Já existe uma unidade com este código da UE.",
      },
    });
  });

  it("não devolve errosCampos quando o 400 não traz campos do formulário", async () => {
    mockedAxios.post.mockRejectedValueOnce(erroAxios(400, { detail: "Inválido" }));

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({ success: false, error: "Inválido" });
  });

  it("ignora mensagens vazias e usa a mensagem do erro", async () => {
    mockedAxios.post.mockRejectedValueOnce(erroAxios(400, { nome: [""], dre: [] }, "Bad Request"));

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({ success: false, error: "Bad Request" });
  });

  it("aceita corpo de erro que não é objeto", async () => {
    mockedAxios.post.mockRejectedValueOnce(erroAxios(400, 42, "Bad Request"));

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({ success: false, error: "Bad Request" });
  });

  it("devolve mensagem genérica no 500", async () => {
    mockedAxios.patch.mockRejectedValueOnce(erroAxios(500, "<html>"));

    const response = await editarUnidadeGestaoAction(1, payload);

    expect(response).toEqual({ success: false, error: "Erro interno no servidor" });
  });

  it("usa a mensagem do erro quando não há corpo de resposta", async () => {
    mockedAxios.post.mockRejectedValueOnce(erroAxios(404, undefined, "Not Found"));

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({ success: false, error: "Not Found" });
  });

  it("usa a mensagem padrão quando o erro não tem mensagem", async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error(""));

    const response = await criarUnidadeGestaoAction(payload);

    expect(response).toEqual({ success: false, error: "Erro ao cadastrar a unidade" });
  });
});
