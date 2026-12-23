import { beforeEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders } from "axios";
import { fetchWithClient } from "./http";
import type { CargosBaseCriarEditar } from "@/types/gestao";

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
  criarCargosBaseAction,
  editarCargosBaseAction,
  fetchCargosBaseAction,
  fetchCargosBaseActionByIdAction,
  fetchModuloCargoBaseAction,
  fetchTiposUnidadeEducacionalAction,
} = await import("./cargos-base");

const API_URL = "https://api.example.com";

const mockCookies = (token: string | undefined) => {
  vi.mocked(cookies).mockResolvedValue({
    get: (key: string) =>
      key === "auth_token" && token ? { value: token } : undefined,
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

const payload: CargosBaseCriarEditar = {
  grupamento: "DOCENCIA",
  codigo_cargo: "111",
  descricao_resumida: "Resumo",
  descricao_completa: "Completa",
  descricao_eol: "Completa",
  situacao_funcional: "EFETIVO",
  status: "ATIVO",
  utilizado_para_funcoes: true,
  utilizado_para_designacoes: false,
  utilizado_para_ste: false,
  utilizado_para_permutas: false,
  cargo_base_ficticio: false,
  testar_laudo: false,
  pesquisar_licencas_no_sigpec: true,
  quantidade_maxima_de_dias_de_licenca: "10",
  permite_substituicao: false,
  possui_periodo_fechado: false,
  data_fim_periodo: null,
  modulo: {
    turmas: [{ valor_inicial: 1, valor_final: 10, valor_modulo: 2 }],
    tipos_unidade_educacional: [{ tipos_ue: ["EMEF"], valor_modulo: 2 }],
  },
};

describe("actions/cargos-base", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = API_URL;
    mockCookies("token-123");
  });

  describe("criarCargosBaseAction", () => {
    it("envia cargo e módulo para o endpoint de cadastro com o token", async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { id: 1 } });

      const response = await criarCargosBaseAction(payload);

      expect(mockedAxios.post.mock.calls).toEqual([
        [
          `${API_URL}/gestao/cargos-base/`,
          payload,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer token-123",
            },
          },
        ],
      ]);
      expect(response).toEqual({ success: true, data: { id: 1 } });
    });

    it("não envia Authorization sem token", async () => {
      mockCookies(undefined);
      mockedAxios.post.mockResolvedValueOnce({ data: { id: 1 } });

      await criarCargosBaseAction(payload);

      expect(mockedAxios.post.mock.calls[0][2]).toEqual({
        headers: { "Content-Type": "application/json" },
      });
    });

    it("retorna os erros do módulo por campo no 400", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, {
          modulo: {
            turmas: [
              {},
              { valor_final: ['O valor "Até" deve ser maior ou igual ao valor "De".'] },
            ],
          },
          codes: { modulo: { turmas: [{}, { valor_final: ["faixa_invalida"] }] } },
          detail: "modulo.turmas.valor_final: ...",
        }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error:
          "Existem campos inválidos no módulo do cargo. Verifique os campos destacados.",
        errosModulo: [
          {
            campo: "modulo.turmas.1.valor_final",
            mensagem: 'O valor "Até" deve ser maior ou igual ao valor "De".',
            codigo: "faixa_invalida",
          },
        ],
      });
    });

    it("usa a mensagem do backend quando o módulo está vazio", async () => {
      const mensagem =
        "Informe ao menos uma faixa ou uma configuração por tipo de UE no módulo do cargo.";
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, {
          modulo: { non_field_errors: [mensagem] },
          codes: { modulo: { non_field_errors: ["modulo_obrigatorio"] } },
        }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: mensagem,
        errosModulo: [
          { campo: "modulo", mensagem, codigo: "modulo_obrigatorio" },
        ],
      });
    });

    it("mantém o detail e o field nos erros que não são do módulo", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, {
          codigo_cargo: ["cargo base com este Código cargo no EOL já existe."],
          detail: "codigo_cargo: cargo base com este Código cargo no EOL já existe.",
          field: "codigo_cargo",
        }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: "codigo_cargo: cargo base com este Código cargo no EOL já existe.",
        field: "codigo_cargo",
      });
    });

    it("usa a primeira mensagem do corpo quando não há detail", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, { grupamento: ["Escolha inválida."] }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({ success: false, error: "Escolha inválida." });
    });

    it("busca a primeira mensagem em erro aninhado", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, { grupamento: [], outro: { campo: ["Mensagem interna."] } }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({ success: false, error: "Mensagem interna." });
    });

    it("usa a mensagem do erro quando o corpo não tem mensagens", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(400, { grupamento: [] }, "Request failed with status code 400"),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: "Request failed with status code 400",
      });
    });

    it("ignora textos vazios e valores que não são mensagens no corpo do erro", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(422, { grupamento: ["", null, 5] }, "Request failed with status code 422"),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: "Request failed with status code 422",
      });
    });

    it("retorna mensagem genérica no 500", async () => {
      mockedAxios.post.mockRejectedValueOnce(
        erroAxios(500, { detail: "Erro interno do servidor." }),
      );

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: "Erro interno no servidor",
      });
    });

    it("usa a mensagem do erro quando não há resposta", async () => {
      mockedAxios.post.mockRejectedValueOnce(new Error("Network Error"));

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({ success: false, error: "Network Error" });
    });

    it("usa a mensagem padrão quando o erro não tem mensagem", async () => {
      mockedAxios.post.mockRejectedValueOnce(erroAxios(400, undefined, ""));

      const response = await criarCargosBaseAction(payload);

      expect(response).toEqual({
        success: false,
        error: "Erro ao criar cargo base",
      });
    });
  });

  describe("editarCargosBaseAction", () => {
    it("envia o PATCH para o cargo com o módulo", async () => {
      const edicao = { descricao_resumida: "Novo", modulo: payload.modulo };
      mockedAxios.patch.mockResolvedValueOnce({ data: { id: 7 } });

      const response = await editarCargosBaseAction(7, edicao);

      expect(mockedAxios.patch.mock.calls).toEqual([
        [
          `${API_URL}/gestao/cargos-base/7/`,
          edicao,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer token-123",
            },
          },
        ],
      ]);
      expect(response).toEqual({ success: true, data: { id: 7 } });
    });

    it("retorna os erros do módulo na edição", async () => {
      mockedAxios.patch.mockRejectedValueOnce(
        erroAxios(400, {
          modulo: {
            tipos_unidade_educacional: [
              { valor_modulo: ["Este campo é obrigatório."] },
            ],
          },
          codes: {
            modulo: { tipos_unidade_educacional: [{ valor_modulo: ["required"] }] },
          },
        }),
      );

      const response = await editarCargosBaseAction(7, {
        modulo: { tipos_unidade_educacional: [] },
      });

      expect(response).toMatchObject({
        success: false,
        errosModulo: [
          {
            campo: "modulo.tipos_unidade_educacional.0.valor_modulo",
            mensagem: "Este campo é obrigatório.",
            codigo: "required",
          },
        ],
      });
    });

    it("usa a mensagem padrão de edição", async () => {
      mockedAxios.patch.mockRejectedValueOnce(erroAxios(400, undefined, ""));

      const response = await editarCargosBaseAction(7, {});

      expect(response).toEqual({
        success: false,
        error: "Erro ao editar cargo base",
      });
    });
  });

  describe("consultas", () => {
    it("busca cargos do EOL com endpoint e fallback de erro corretos", async () => {
      vi.mocked(fetchWithClient).mockResolvedValueOnce({
        success: true,
        data: [{ codigoCargo: 1, nomeCargo: "Cargo" }],
      } as never);

      const response = await fetchCargosBaseAction();

      expect(fetchWithClient).toHaveBeenCalledWith(
        "/gestao/cargos-eol/",
        {},
        "Erro ao buscar as insubsistencias",
      );
      expect(response).toEqual({
        success: true,
        data: [{ codigoCargo: 1, nomeCargo: "Cargo" }],
      });
    });

    it("busca cargo base por id com endpoint e fallback corretos", async () => {
      vi.mocked(fetchWithClient).mockResolvedValueOnce({
        success: true,
        data: { id: 9 },
      } as never);

      const response = await fetchCargosBaseActionByIdAction(9);

      expect(fetchWithClient).toHaveBeenCalledWith(
        "/gestao/cargos-base/9/",
        {},
        "Erro ao buscar o cargo base",
      );
      expect(response).toEqual({ success: true, data: { id: 9 } });
    });

    it("busca o módulo do cargo base", async () => {
      vi.mocked(fetchWithClient).mockResolvedValueOnce({
        success: true,
        data: { turmas: [] },
      } as never);

      const response = await fetchModuloCargoBaseAction(9);

      expect(fetchWithClient).toHaveBeenCalledWith(
        "/gestao/cargos-base/9/modulo/",
        {},
        "Erro ao buscar o módulo do cargo",
      );
      expect(response).toEqual({ success: true, data: { turmas: [] } });
    });

    it("busca os tipos de unidade educacional", async () => {
      vi.mocked(fetchWithClient).mockResolvedValueOnce({
        success: true,
        data: [{ codigo: "EMEF", descricao: "EMEF" }],
      } as never);

      const response = await fetchTiposUnidadeEducacionalAction();

      expect(fetchWithClient).toHaveBeenCalledWith(
        "/gestao/tipos-unidade-educacional/",
        {},
        "Erro ao buscar os tipos de unidade educacional",
      );
      expect(response).toEqual({
        success: true,
        data: [{ codigo: "EMEF", descricao: "EMEF" }],
      });
    });
  });
});
