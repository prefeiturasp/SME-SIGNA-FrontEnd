import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import { MENSAGEM_CORPO_INVALIDO, encaminharDownload } from "./encaminharDownload";

const { axiosPostMock } = vi.hoisted(() => ({ axiosPostMock: vi.fn() }));

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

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

const buildRequest = (body: string = "{}") =>
  new Request("http://localhost/download/x", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

const toArrayBuffer = (texto: string) => new TextEncoder().encode(texto).buffer as ArrayBuffer;

const buildAxiosError = (status: number, data?: ArrayBuffer) => {
  const error = new AxiosError("Request failed");
  error.response = { status, statusText: "", headers: {}, config: { headers: new AxiosHeaders() }, data };
  return error;
};

const opcoes = { endpoint: "/arquivo/", mensagemPadrao: "Erro padrão" };

describe("encaminharDownload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://backend/api");
    mockToken("token-123");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("retorna 401 sem token", async () => {
    mockToken();

    const response = await encaminharDownload(buildRequest(), opcoes);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ detail: "Usuário não autenticado" });
    expect(axiosPostMock).not.toHaveBeenCalled();
  });

  it("retorna 400 quando o corpo não é JSON válido", async () => {
    const response = await encaminharDownload(buildRequest("{inválido"), opcoes);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ detail: MENSAGEM_CORPO_INVALIDO });
    expect(axiosPostMock).not.toHaveBeenCalled();
  });

  it("envia o payload ao endpoint e repassa só os headers de texto", async () => {
    axiosPostMock.mockResolvedValueOnce({
      data: toArrayBuffer("arquivo"),
      headers: { "content-type": "application/pdf", "content-disposition": ["a", "b"] },
    });

    const response = await encaminharDownload(buildRequest('{"ids":[1]}'), opcoes);

    expect(axiosPostMock).toHaveBeenCalledWith(
      "http://backend/api/arquivo/",
      { ids: [1] },
      { headers: { Authorization: "Bearer token-123" }, responseType: "arraybuffer" }
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBeNull();
    expect(await response.text()).toBe("arquivo");
  });

  it("repassa o detail do erro do backend", async () => {
    const extrairMensagem = vi.fn();
    axiosPostMock.mockRejectedValueOnce(
      buildAxiosError(400, toArrayBuffer(JSON.stringify({ detail: "Sem permissão" })))
    );

    const response = await encaminharDownload(buildRequest(), { ...opcoes, extrairMensagem });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ detail: "Sem permissão" });
    expect(extrairMensagem).not.toHaveBeenCalled();
  });

  it("usa extrairMensagem quando o erro não tem detail em texto", async () => {
    axiosPostMock.mockRejectedValueOnce(
      buildAxiosError(400, toArrayBuffer(JSON.stringify({ campo: "Campo obrigatório" })))
    );

    const response = await encaminharDownload(buildRequest(), {
      ...opcoes,
      extrairMensagem: (corpo) => corpo.campo as string,
    });

    expect(await response.json()).toEqual({ detail: "Campo obrigatório" });
  });

  it("usa a mensagem padrão quando extrairMensagem não encontra nada", async () => {
    axiosPostMock.mockRejectedValueOnce(buildAxiosError(400, toArrayBuffer("{}")));

    const response = await encaminharDownload(buildRequest(), {
      ...opcoes,
      extrairMensagem: () => undefined,
    });

    expect(await response.json()).toEqual({ detail: "Erro padrão" });
  });

  it.each([
    ["sem extrairMensagem", toArrayBuffer(JSON.stringify({ campo: "x" }))],
    ["corpo JSON nulo", toArrayBuffer("null")],
    ["corpo que não é JSON", toArrayBuffer("<html>")],
    ["sem corpo", undefined],
  ])("usa a mensagem padrão: %s", async (_, data) => {
    axiosPostMock.mockRejectedValueOnce(buildAxiosError(502, data));

    const response = await encaminharDownload(buildRequest(), opcoes);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ detail: "Erro padrão" });
  });

  it("retorna 500 quando a falha não tem resposta do backend", async () => {
    axiosPostMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

    const response = await encaminharDownload(buildRequest(), opcoes);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ detail: "Erro padrão" });
  });
});
