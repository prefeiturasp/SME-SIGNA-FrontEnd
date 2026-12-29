import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import { POST } from "./route";

const { axiosPostMock } = vi.hoisted(() => ({ axiosPostMock: vi.fn() }));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("axios", async () => {
  const actual = await vi.importActual<typeof import("axios")>("axios");
  return {
    ...actual,
    default: { ...actual.default, post: axiosPostMock, isAxiosError: actual.default.isAxiosError },
  };
});

const mockToken = (token?: string) => {
  vi.mocked(cookies).mockResolvedValue({
    get: () => (token ? { value: token } : undefined),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
};

const buildRequest = (body: unknown) =>
  new Request("http://localhost/download/relatorio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const buildAxiosError = (status: number, data?: ArrayBuffer) => {
  const error = new AxiosError("Request failed");
  error.response = { status, statusText: "", headers: {}, config: { headers: new AxiosHeaders() }, data };
  return error;
};

const toArrayBuffer = (texto: string) => new TextEncoder().encode(texto).buffer as ArrayBuffer;

describe("POST /download/relatorio", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://backend/api");
  });

  it("retorna 401 sem token", async () => {
    mockToken();
    const response = await POST(buildRequest({}));

    expect(response.status).toBe(401);
    expect(axiosPostMock).not.toHaveBeenCalled();
  });

  it("repassa o arquivo e os headers do backend", async () => {
    mockToken("token-123");
    axiosPostMock.mockResolvedValueOnce({
      data: toArrayBuffer("xlsx"),
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": 'attachment; filename="relatorio.xlsx"',
      },
    });

    const payload = { tipo: "DESIGNACAO", colunas: ["dre"] };
    const response = await POST(buildRequest(payload));

    expect(axiosPostMock).toHaveBeenCalledWith(
      "http://backend/api/designacao/relatorios/exportar/",
      payload,
      { headers: { Authorization: "Bearer token-123" }, responseType: "arraybuffer" }
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="relatorio.xlsx"');
  });

  it("decodifica o detail do erro do backend", async () => {
    mockToken("token-123");
    axiosPostMock.mockRejectedValueOnce(
      buildAxiosError(400, toArrayBuffer(JSON.stringify({ detail: "Filtros inválidos" })))
    );

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ detail: "Filtros inválidos" });
  });

  it("usa mensagem padrão quando o erro não tem corpo legível", async () => {
    mockToken("token-123");
    axiosPostMock.mockRejectedValueOnce(buildAxiosError(500, toArrayBuffer("<html>")));

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ detail: "Erro ao exportar o relatório" });
  });

  it("usa mensagem padrão quando o JSON do erro não tem detail em texto", async () => {
    mockToken("token-123");
    axiosPostMock.mockRejectedValueOnce(
      buildAxiosError(422, toArrayBuffer(JSON.stringify({ detail: ["campo inválido"] })))
    );

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ detail: "Erro ao exportar o relatório" });
  });

  it("usa mensagem padrão quando o erro vem sem corpo", async () => {
    mockToken("token-123");
    axiosPostMock.mockRejectedValueOnce(buildAxiosError(404));

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ detail: "Erro ao exportar o relatório" });
  });

  it("retorna 500 quando a falha não tem resposta do backend", async () => {
    mockToken("token-123");
    axiosPostMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ detail: "Erro ao exportar o relatório" });
  });

  it("ignora headers do backend que não são texto", async () => {
    mockToken("token-123");
    axiosPostMock.mockResolvedValueOnce({
      data: toArrayBuffer("xlsx"),
      headers: { "content-type": ["a", "b"] },
    });

    const response = await POST(buildRequest({}));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBeNull();
  });

  it("retorna 400 quando o corpo da requisição não é JSON válido", async () => {
    mockToken("token-123");

    const response = await POST(
      new Request("http://localhost/download/relatorio", { method: "POST", body: "{inválido" })
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ detail: "Corpo da requisição inválido" });
    expect(axiosPostMock).not.toHaveBeenCalled();
  });
});
