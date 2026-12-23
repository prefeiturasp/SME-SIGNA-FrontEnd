import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import type { FormDesignacaoEServidorIndicado } from "@/app/pages/designacoes/DesignacaoContext";

// ── Mocks ────────────────────────────────────────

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

vi.mock("@/utils/designacao/mapearPayload", () => ({
    mapearPayloadDesignacao: vi.fn(() => ({ dre: "dre-1" })),
}));

vi.mock("@/actions/cargos", () => ({
    getCargos: vi.fn(() => Promise.resolve([])),
}));

// ── Helpers ──────────────────────────────────────

const { cookies } = await import("next/headers");
const { designacaoAction } = await import("./cadastro-designacao");

const mockCookies = (token: string | undefined) => {
    vi.mocked(cookies).mockResolvedValue({
        get: (key: string) =>
            key === "auth_token" && token ? { value: token } : undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
};

const formDataMock = {
    dre: "dre-1",
    ue: "ue-1",
} as unknown as FormDesignacaoEServidorIndicado;

// ── Testes ───────────────────────────────────────

describe("designacaoAction", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.NEXT_PUBLIC_API_URL = "https://api.example.com";
    });

    it("retorna erro se formData for null", async () => {
        const result = await designacaoAction(null, null);

        expect(result).toEqual({
            success: false,
            error: "Dados do formulário ausentes.",
        });
    });

    it("retorna sucesso quando axios.post resolve", async () => {
        mockCookies("token-abc");
        mockedAxios.post.mockResolvedValueOnce({ data: { id: 1 } });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({ success: true, data: { id: 1 } });
    });

    it("retorna sucesso quando axios.patch resolve para edição", async () => {
        mockCookies("token-abc");
        mockedAxios.patch.mockResolvedValueOnce({ data: { id: 99 } });

        const result = await designacaoAction(formDataMock, "99");

        expect(result).toEqual({ success: true, data: { id: 99 } });
        expect(mockedAxios.patch).toHaveBeenCalledWith(
            "https://api.example.com/designacao/designacoes/99/",
            { dre: "dre-1" },
            expect.any(Object)
        );
    });

    it("envia Authorization header quando auth_token está presente", async () => {
        mockCookies("meu-token");
        mockedAxios.post.mockResolvedValueOnce({ data: {} });

        await designacaoAction(formDataMock, null);

        expect(mockedAxios.post).toHaveBeenCalledWith(
            "https://api.example.com/designacao/designacoes/",
            { dre: "dre-1" },
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: "Bearer meu-token",
                }),
            })
        );
    });

    it("não envia Authorization header quando auth_token está ausente", async () => {
        mockCookies(undefined);
        mockedAxios.post.mockResolvedValueOnce({ data: {} });

        await designacaoAction(formDataMock, null);

        const callHeaders = mockedAxios.post.mock.calls[0][2]?.headers as Record<string, string>;
        expect(callHeaders).not.toHaveProperty("Authorization");
    });

    it("retorna erro 500 com mensagem específica", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: { status: 500, data: {} },
            message: "Request failed",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Erro interno no servidor",
            field: undefined,
        });
    });

    it("retorna mensagem do campo detail quando presente na resposta", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: {
                status: 400,
                data: { detail: "Campo obrigatório ausente." },
            },
            message: "Request failed",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Campo obrigatório ausente.",
            field: undefined,
        });
    });

    it("retorna os erros da substituição do Diretor quando o backend envia codes", async () => {
        mockCookies("token");

        const mensagem =
            "A substituição do Diretor não pode ultrapassar 30 dias. É necessária a realização de eleição para o cargo de Diretor.";
        mockedAxios.patch.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    data_fim: [mensagem],
                    codes: { data_fim: ["eleicao_necessaria"] },
                    detail: `data_fim: ${mensagem}`,
                },
            },
            message: "Request failed",
        });

        const result = await designacaoAction(formDataMock, "10");

        expect(result).toEqual({
            success: false,
            error: `Data fim: ${mensagem}`,
            field: undefined,
            errosSubstituicaoDiretor: { eleicao: mensagem },
        });
    });

    it("retorna o bloqueio do Assistente de Diretor quando o backend envia assistente_diretor", async () => {
        mockCookies("token");

        const mensagem =
            "O servidor não pode ser designado para o cargo de Diretor por já possuir o cargo sobreposto de Assistente de Diretor.";
        mockedAxios.post.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    indicado_codigo_cargo_sobreposto: [mensagem],
                    codes: { indicado_codigo_cargo_sobreposto: ["assistente_diretor"] },
                    detail: mensagem,
                },
            },
            message: "Request failed",
        });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: mensagem,
            field: undefined,
            errosSubstituicaoDiretor: { indicado: mensagem },
        });
    });

    it("retorna o bloqueio de período sobreposto quando o backend envia periodo_sobreposto", async () => {
        mockCookies("token");

        const mensagem =
            "Já existe designação em substituição a este titular, para este cargo nesta unidade, vigente até 31/01/2024. A nova designação só pode iniciar a partir do dia seguinte ao término da anterior (01/02/2024).";
        mockedAxios.post.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    data_inicio: [mensagem],
                    codes: { data_inicio: ["periodo_sobreposto"] },
                    detail: `data_inicio: ${mensagem}`,
                },
            },
            message: "Request failed",
        });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: `Data inicio: ${mensagem}`,
            field: undefined,
            erroPeriodoSobreposto: mensagem,
        });
    });

    it("retorna o bloqueio de data futura quando o backend envia data_futura_sem_periodo", async () => {
        mockCookies("token");

        const mensagem = 'Não é possível criar uma designação com data futura sem informar a data "Até".';
        mockedAxios.post.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    data_fim: [mensagem],
                    codes: { data_fim: ["data_futura_sem_periodo"] },
                    detail: `data_fim: ${mensagem}`,
                },
            },
            message: "Request failed",
        });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: `Data fim: ${mensagem}`,
            field: undefined,
            erroDataFuturaSemPeriodo: mensagem,
        });
    });

    it("retorna campo field quando presente na resposta de erro", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: {
                status: 422,
                data: { detail: "Valor inválido.", field: "indicado_rf" },
            },
            message: "Request failed",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Valor inválido.",
            field: "indicado_rf",
        });
    });

    it("humaniza o(s) nome(s) de campo no detail retornado pelo backend", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    detail:
                        "numero_portaria: Certifique-se de que este valor seja menor ou igual a 2147483647.; indicado_local_exercicio: Este campo pode não estar em branco.",
                },
            },
            message: "Request failed",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error:
                "Numero portaria: Certifique-se de que este valor seja menor ou igual a 2147483647.; Indicado local exercicio: Este campo pode não estar em branco.",
            field: undefined,
        });
    });

    it("exibe o texto do backend quando a unidade não tem código EH", async () => {
        mockCookies("token");
        const mensagem =
            "Esta unidade ainda não tem código da Estrutura Hierárquica (EH). Ela pode estar inativa ou ter sido criada recentemente. Procure a Gestão.";

        mockedAxios.post.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    codigo_hierarquico: [mensagem],
                    codes: { codigo_hierarquico: ["blank"] },
                    detail: `codigo_hierarquico: ${mensagem}`,
                },
            },
            message: "Request failed with status code 400",
        });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({ success: false, error: mensagem, field: undefined });
    });

    it("usa error.message como fallback quando não há response.data.detail", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: { status: 404, data: {} },
            message: "Network Error",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Network Error",
            field: undefined,
        });
    });

    it("usa mensagem padrão quando não há response nem error.message", async () => {
        mockCookies("token");

        const axiosError = {
            isAxiosError: true,
            response: undefined,
            message: "",
        };
        mockedAxios.post.mockRejectedValueOnce(axiosError);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Erro ao salvar designação",
            field: undefined,
        });
    });

    it("chama mapearPayloadDesignacao com o formData recebido", async () => {
        mockCookies("token");
        mockedAxios.post.mockResolvedValueOnce({ data: {} });

        const { mapearPayloadDesignacao } = await import("@/utils/designacao/mapearPayload");

        await designacaoAction(formDataMock, null);

        expect(mapearPayloadDesignacao).toHaveBeenCalledWith(formDataMock, []);
    });

    it("usa lista de cargos vazia quando getCargos falha", async () => {
        mockCookies("token");
        mockedAxios.post.mockResolvedValueOnce({ data: {} });

        const { getCargos } = await import("@/actions/cargos");
        vi.mocked(getCargos).mockRejectedValueOnce(new Error("falha ao buscar cargos"));

        const { mapearPayloadDesignacao } = await import("@/utils/designacao/mapearPayload");

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({ success: true, data: {} });
        expect(mapearPayloadDesignacao).toHaveBeenCalledWith(formDataMock, []);
    });

    it("retorna erro de dados incompletos quando o payload não puder ser montado", async () => {
        mockCookies("token");
        const { mapearPayloadDesignacao } = await import("@/utils/designacao/mapearPayload");
        vi.mocked(mapearPayloadDesignacao).mockReturnValueOnce(null);

        const result = await designacaoAction(formDataMock, null);

        expect(result).toEqual({
            success: false,
            error: "Dados do formulário incompletos: servidor indicado, data de início ou tipo de vaga não informados.",
        });
        expect(mockedAxios.post.mock.calls).toHaveLength(0);
    });

    it("mantém sem humanizar os trechos do detail cujo campo não está em snake_case", async () => {
        mockCookies("token");
        mockedAxios.post.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: { detail: "Data Inicio: obrigatória; data_fim: inválida" },
            },
            message: "Request failed",
        });

        const result = await designacaoAction(formDataMock, null);

        expect(result).toMatchObject({
            success: false,
            error: "Data Inicio: obrigatória; Data fim: inválida",
        });
    });
});
