import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchWithClient, postWithClient, sanitizeParams } from "./http";
import { getApiClient } from "@/lib/api";
import { handleApiError } from "@/lib/api-error";

vi.mock("@/lib/api", () => ({
  getApiClient: vi.fn(),
}));

vi.mock("@/lib/api-error", () => ({
  handleApiError: vi.fn(),
}));

const apiClient = {
  get: vi.fn(),
  post: vi.fn(),
};

type ApiClient = Awaited<ReturnType<typeof getApiClient>>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getApiClient).mockResolvedValue(apiClient as unknown as ApiClient);
});

describe("sanitizeParams", () => {
  it("descarta vazios, undefined e null", () => {
    expect(sanitizeParams({ a: "1", b: "", c: undefined, d: null, e: 0 })).toEqual({ a: "1", e: 0 });
  });
});

describe("fetchWithClient", () => {
  it("envia os filtros na query string", async () => {
    apiClient.get.mockResolvedValueOnce({ data: [1] });

    const result = await fetchWithClient("/url/", { dre: "1", ue: "" }, "Erro");

    expect(apiClient.get).toHaveBeenCalledWith("/url/", { params: { dre: "1" } });
    expect(result).toEqual({ success: true, data: [1] });
  });
});

describe("postWithClient", () => {
  it("envia os filtros no corpo do POST", async () => {
    apiClient.post.mockResolvedValueOnce({ data: [1] });

    const result = await postWithClient("/url/", { dre: "1", ue: "", nome: undefined }, "Erro");

    expect(apiClient.post).toHaveBeenCalledWith("/url/", { dre: "1" });
    expect(result).toEqual({ success: true, data: [1] });
  });

  it("devolve erro sem cliente autenticado", async () => {
    vi.mocked(getApiClient).mockResolvedValueOnce(null as unknown as ApiClient);

    expect(await postWithClient("/url/", {}, "Erro")).toEqual({
      success: false,
      error: "Usuário não autenticado",
    });
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("devolve a mensagem tratada do erro da API", async () => {
    const erro = new Error("Request failed with status code 400");
    apiClient.post.mockRejectedValueOnce(erro);
    vi.mocked(handleApiError).mockReturnValueOnce("Erro ao gerar");

    expect(await postWithClient("/url/", { dre: "1" }, "Erro ao gerar")).toEqual({
      success: false,
      error: "Erro ao gerar",
    });
    expect(handleApiError).toHaveBeenCalledWith(erro, "Erro ao gerar");
  });
});
