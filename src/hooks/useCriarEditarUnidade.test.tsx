import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  ErroSalvarUnidade,
  parseIdUnidade,
  unidadeParaFormulario,
  useCriarEditarUnidade,
} from "./useCriarEditarUnidade";
import {
  criarUnidadeGestaoAction,
  editarUnidadeGestaoAction,
  fetchOpcoesFiltroUnidadesAction,
  fetchUnidadeGestaoByIdAction,
} from "@/actions/unidades-gestao";
import { getDREs, getUEs } from "@/actions/unidades";
import { getDesignacaoUnidadeAction } from "@/actions/designacao-unidade";
import type { DesignacaoUnidadeResult } from "@/types/designacao-unidade";
import type { UnidadeGestao } from "@/types/gestao";
import type { FormSchemaUnidadeData } from "@/components/dashboard/Gestao/FormUnidade/FormSchemaUnidade";

const { pushMock, successMock, errorMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  successMock: vi.fn(),
  errorMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ success: successMock, error: errorMock }),
}));

vi.mock("@/actions/unidades-gestao", () => ({
  criarUnidadeGestaoAction: vi.fn(),
  editarUnidadeGestaoAction: vi.fn(),
  fetchUnidadeGestaoByIdAction: vi.fn(),
  fetchOpcoesFiltroUnidadesAction: vi.fn(),
}));

vi.mock("@/actions/unidades", () => ({
  getDREs: vi.fn(),
  getUEs: vi.fn(),
}));

vi.mock("@/actions/designacao-unidade", () => ({
  getDesignacaoUnidadeAction: vi.fn(),
}));

const unidade: UnidadeGestao = {
  id: 4,
  nome: "EMEF Teste",
  codigo_hierarquico: "123456789012345",
  dre: "DRE BUTANTA",
  tipo_ue: "EMEF",
  codigo_ue: "090450",
  distrito: "BUTANTA",
  artigo: "a",
  observacoes: "obs",
  codigo_hierarquico_ate_2018: "",
  criado_em: "2026-11-01T10:00:00Z",
  atualizado_em: "2026-11-02T10:00:00Z",
};

const valores: FormSchemaUnidadeData = unidadeParaFormulario(unidade);

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("parseIdUnidade", () => {
  it.each([
    [null, null],
    ["", null],
    ["abc", null],
    ["-1", null],
    ["1.5", null],
    ["7", 7],
  ])("converte %s em %s", (entrada, esperado) => {
    expect(parseIdUnidade(entrada)).toBe(esperado);
  });
});

describe("unidadeParaFormulario", () => {
  it("mantém os valores da unidade", () => {
    expect(unidadeParaFormulario(unidade)).toEqual({
      nome: "EMEF Teste",
      codigo_hierarquico: "123456789012345",
      dre: "DRE BUTANTA",
      tipo_ue: "EMEF",
      codigo_ue: "090450",
      distrito: "BUTANTA",
      artigo: "a",
      observacoes: "obs",
      codigo_hierarquico_ate_2018: "",
    });
  });

  it("troca nulos por texto vazio", () => {
    const comNulos = {
      id: 1,
      nome: null,
      codigo_hierarquico: null,
      dre: null,
      tipo_ue: null,
      codigo_ue: null,
      distrito: null,
      artigo: "o",
      observacoes: null,
      codigo_hierarquico_ate_2018: null,
    } as unknown as UnidadeGestao;

    expect(unidadeParaFormulario(comNulos)).toEqual({
      nome: "",
      codigo_hierarquico: "",
      dre: "",
      tipo_ue: "",
      codigo_ue: "",
      distrito: "",
      artigo: "o",
      observacoes: "",
      codigo_hierarquico_ate_2018: "",
    });
  });
});

const origemEol = { codigoDre: "108100", codigoUe: "090450" };

const respostaEh = (codigo_hierarquico: string | null): DesignacaoUnidadeResult =>
  ({ success: true, data: { codigo_hierarquico } }) as unknown as DesignacaoUnidadeResult;

describe("useCriarEditarUnidade", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchOpcoesFiltroUnidadesAction).mockResolvedValue({
      success: true,
      data: { dres: ["Diretoria Regional de Educação Butantã"], tipos_ue: ["EMEF"] },
    });
    vi.mocked(getDREs).mockResolvedValue([
      { codigoDRE: "108100", nomeDRE: "DIRETORIA REGIONAL DE EDUCACAO BUTANTA", siglaDRE: "DRE - BT" },
    ]);
    vi.mocked(getUEs).mockResolvedValue([
      { codigoEscola: "090450", nomeEscola: "PROF JOAO", siglaTipoEscola: "EMEF   " },
    ]);
    vi.mocked(getDesignacaoUnidadeAction).mockResolvedValue(respostaEh("123456789012345"));
  });

  it("preenche o cadastro com a DRE, a UE e o EH do EOL", async () => {
    const { result } = renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    expect(result.current.vindoDoEol).toBe(true);
    await waitFor(() => expect(result.current.form.getValues("nome")).toBe("EMEF PROF JOAO"));
    await waitFor(() =>
      expect(result.current.form.getValues("codigo_hierarquico")).toBe("123456789012345")
    );
    expect(result.current.form.getValues()).toEqual(
      expect.objectContaining({
        dre: "Diretoria Regional de Educação Butantã",
        tipo_ue: "EMEF",
        codigo_ue: "090450",
        artigo: "a",
      })
    );
    expect(getUEs).toHaveBeenCalledWith("108100", undefined);
    expect(getDesignacaoUnidadeAction).toHaveBeenCalledWith("090450");
    expect(result.current.isLoadingUnidade).toBe(false);
    expect(result.current.isLoadingCodigoHierarquico).toBe(false);
    expect(result.current.codigoHierarquicoDoEol).toBe(true);
  });

  it("usa o EH do EOL mesmo que o campo já tenha valor", async () => {
    let resolverEh: (valor: DesignacaoUnidadeResult) => void = () => {};
    vi.mocked(getDesignacaoUnidadeAction).mockReturnValue(
      new Promise((resolve) => {
        resolverEh = resolve;
      })
    );
    const { result } = renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    await waitFor(() => expect(result.current.isLoadingCodigoHierarquico).toBe(true));
    act(() => result.current.form.setValue("codigo_hierarquico", "999999999999999"));
    await act(async () => resolverEh(respostaEh("123456789012345")));

    await waitFor(() => expect(result.current.isLoadingCodigoHierarquico).toBe(false));
    expect(result.current.form.getValues("codigo_hierarquico")).toBe("123456789012345");
  });

  it("deixa o EH vazio quando o EOL não o encontra", async () => {
    vi.mocked(getDesignacaoUnidadeAction).mockResolvedValue(respostaEh(null));
    const { result } = renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    await waitFor(() => expect(result.current.form.getValues("nome")).toBe("EMEF PROF JOAO"));
    await waitFor(() => expect(result.current.isLoadingCodigoHierarquico).toBe(false));
    expect(result.current.form.getValues("codigo_hierarquico")).toBe("");
    expect(result.current.codigoHierarquicoDoEol).toBe(false);
  });

  it("deixa o EH vazio quando a busca no EOL falha", async () => {
    vi.mocked(getDesignacaoUnidadeAction).mockResolvedValue({ success: false, error: "timeout" });
    const { result } = renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    await waitFor(() => expect(result.current.isLoadingCodigoHierarquico).toBe(false));
    expect(result.current.form.getValues("codigo_hierarquico")).toBe("");
    expect(result.current.codigoHierarquicoDoEol).toBe(false);
  });

  it("avisa quando a UE escolhida não está mais no EOL", async () => {
    vi.mocked(getUEs).mockResolvedValue([]);
    const { result } = renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    await waitFor(() =>
      expect(errorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Não encontramos a unidade selecionada no EOL. Preencha os dados manualmente.",
        })
      )
    );
    expect(result.current.form.getValues("nome")).toBe("");
  });

  it("avisa quando a DRE escolhida não está no EOL", async () => {
    vi.mocked(getDREs).mockResolvedValue([]);
    renderHook(() => useCriarEditarUnidade(null, origemEol), { wrapper });

    await waitFor(() => expect(errorMock).toHaveBeenCalled());
  });

  it("ignora o EOL na edição", async () => {
    vi.mocked(fetchUnidadeGestaoByIdAction).mockResolvedValue({ success: true, data: unidade });
    const { result } = renderHook(() => useCriarEditarUnidade(4, origemEol), { wrapper });

    await waitFor(() => expect(result.current.form.getValues("nome")).toBe("EMEF Teste"));
    expect(result.current.vindoDoEol).toBe(false);
    expect(getUEs).not.toHaveBeenCalled();
    expect(getDesignacaoUnidadeAction).not.toHaveBeenCalled();
  });

  it("cadastra a unidade e volta para a listagem", async () => {
    vi.mocked(criarUnidadeGestaoAction).mockResolvedValue({ success: true, data: unidade });
    const { result } = renderHook(() => useCriarEditarUnidade(), { wrapper });

    expect(fetchUnidadeGestaoByIdAction).not.toHaveBeenCalled();

    await act(() => result.current.onSubmitForm(valores));

    expect(criarUnidadeGestaoAction).toHaveBeenCalledWith(valores);
    expect(successMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "A unidade foi cadastrada.",
    });
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/unidades");
  });

  it("carrega a unidade no formulário e salva a edição", async () => {
    vi.mocked(fetchUnidadeGestaoByIdAction).mockResolvedValue({ success: true, data: unidade });
    vi.mocked(editarUnidadeGestaoAction).mockResolvedValue({ success: true, data: unidade });
    const { result } = renderHook(() => useCriarEditarUnidade(4), { wrapper });

    await waitFor(() => expect(result.current.form.getValues("nome")).toBe("EMEF Teste"));
    expect(result.current.form.getValues()).toEqual(valores);

    await act(() => result.current.onSubmitForm(valores));

    expect(editarUnidadeGestaoAction).toHaveBeenCalledWith(4, valores);
    expect(successMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: "As alterações foram salvas." })
    );
  });

  it("notifica quando não consegue carregar a unidade", async () => {
    vi.mocked(fetchUnidadeGestaoByIdAction).mockResolvedValue({ success: false, error: "404" });
    renderHook(() => useCriarEditarUnidade(4), { wrapper });

    await waitFor(() =>
      expect(errorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Não conseguimos carregar a unidade. Por favor, tente novamente.",
        })
      )
    );
  });

  it("marca os campos com erro do backend e não sai da tela", async () => {
    vi.mocked(criarUnidadeGestaoAction).mockResolvedValue({
      success: false,
      error: "Já existe uma unidade com este código hierárquico (EH).",
      errosCampos: { codigo_hierarquico: "Já existe uma unidade com este código hierárquico (EH)." },
    });
    const { result } = renderHook(() => useCriarEditarUnidade(), { wrapper });

    await act(() => result.current.onSubmitForm(valores));

    expect(result.current.form.getFieldState("codigo_hierarquico").error?.message).toBe(
      "Já existe uma unidade com este código hierárquico (EH)."
    );
    expect(errorMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Já existe uma unidade com este código hierárquico (EH).",
      clearPrevious: true,
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it.each([
    [null, "Não conseguimos cadastrar a unidade. Por favor, tente novamente."],
    [4, "Não conseguimos salvar as alterações. Por favor, tente novamente."],
  ])("usa mensagem padrão quando o erro vem sem texto (id %s)", async (id, mensagem) => {
    vi.mocked(fetchUnidadeGestaoByIdAction).mockResolvedValue({ success: true, data: unidade });
    vi.mocked(criarUnidadeGestaoAction).mockResolvedValue({ success: false, error: "" });
    vi.mocked(editarUnidadeGestaoAction).mockResolvedValue({ success: false, error: "" });
    const { result } = renderHook(() => useCriarEditarUnidade(id), { wrapper });

    await act(() => result.current.onSubmitForm(valores));

    expect(errorMock).toHaveBeenCalledWith(expect.objectContaining({ description: mensagem }));
  });

  it("ErroSalvarUnidade guarda os erros por campo", () => {
    const erro = new ErroSalvarUnidade({ success: false, error: "x", errosCampos: { nome: "y" } });

    expect(erro.message).toBe("x");
    expect(erro.errosCampos).toEqual({ nome: "y" });
    expect(erro.name).toBe("ErroSalvarUnidade");
  });
});
