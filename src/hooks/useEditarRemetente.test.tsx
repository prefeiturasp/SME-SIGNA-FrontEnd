import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  defaultValuesRemetente,
  formularioParaPayload,
  parseIdRemetente,
  remetenteParaFormulario,
  URL_LISTAGEM_REMETENTES,
  urlEdicaoRemetente,
  useEditarRemetente,
} from "./useEditarRemetente";
import { editarRemetenteAction, fetchRemetenteByIdAction } from "@/actions/remetentes";
import type { Remetente } from "@/types/gestao";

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

vi.mock("@/actions/remetentes", () => ({
  editarRemetenteAction: vi.fn(),
  fetchRemetenteByIdAction: vi.fn(),
}));

const remetente: Remetente = {
  id: 1,
  tipo: "CHEFE_GABINETE",
  tipo_display: "Chefe de Gabinete",
  nome_assinante: "Ana Paula de Oliveira",
  cargo: "Chefe de Gabinete",
  orgao: "Secretaria Municipal de Educação",
  descricao_introducao: "A Chefe de Gabinete",
  setor_responsavel: "SME-Núcleo Administrativo",
  cabecalho_laudas: "PORTARIAS EXPEDIDAS PELA CHEFE DE GABINETE",
  cabecalho_laudas_2: "DESPACHOS EXPEDIDOS PELA CHEFE DE GABINETE",
  cabecalho_folhas_info: "GABINETE DO SECRETÁRIO",
  cabecalho_oficios: "GABINETE DO SECRETÁRIO",
  rodape_oficios: "Rua Exemplo, 100",
  criado_em: "2026-12-07T10:00:00Z",
  atualizado_em: "2026-12-07T10:00:00Z",
};

const { id: _id, tipo: _tipo, tipo_display: _td, criado_em: _c, atualizado_em: _a, ...campos } = remetente;

let queryClient: QueryClient;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const MENSAGEM_ERRO = "Não conseguimos salvar as alterações. Por favor, tente novamente.";

describe("helpers", () => {
  it("parseIdRemetente aceita só inteiros positivos", () => {
    expect(parseIdRemetente("3")).toBe(3);
    expect(parseIdRemetente(null)).toBeNull();
    expect(parseIdRemetente("")).toBeNull();
    expect(parseIdRemetente("0")).toBeNull();
    expect(parseIdRemetente("1.5")).toBeNull();
    expect(parseIdRemetente("abc")).toBeNull();
  });

  it("monta a URL da edição", () => {
    expect(urlEdicaoRemetente(2)).toBe("/pages/gestao/editar-remetente?id=2");
  });

  it("preenche o formulário com os dados atuais e o período vazio", () => {
    expect(remetenteParaFormulario(remetente)).toEqual({ periodo: null, motivo: null, ...campos });
  });

  it("usa texto vazio para campos ausentes", () => {
    expect(
      remetenteParaFormulario({ id: 1 } as unknown as Remetente)
    ).toEqual(defaultValuesRemetente);
  });

  it("converte o período para datas da API", () => {
    expect(
      formularioParaPayload({
        ...defaultValuesRemetente,
        periodo: { from: new Date(2026, 9, 10), to: new Date(2026, 10, 2) },
      })
    ).toMatchObject({ data_inicio: "2026-10-10", data_fim: "2026-11-02" });
  });

  it("envia o motivo como número e nulo sem motivo", () => {
    expect(
      formularioParaPayload({
        ...defaultValuesRemetente,
        periodo: { from: new Date(2026, 9, 10), to: new Date(2026, 10, 2) },
        motivo: "4",
      })
    ).toMatchObject({ motivo: 4 });
    expect(formularioParaPayload(defaultValuesRemetente)).toMatchObject({ motivo: null });
  });

  it("envia datas nulas sem período", () => {
    const payload = formularioParaPayload({ ...defaultValuesRemetente, cargo: "X" });
    expect(payload).toMatchObject({ cargo: "X", data_inicio: null, data_fim: null });
    expect(payload).not.toHaveProperty("periodo");
  });
});

describe("useEditarRemetente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(fetchRemetenteByIdAction).mockResolvedValue({ success: true, data: remetente });
  });

  it("carrega o remetente e preenche o formulário", async () => {
    const { result } = renderHook(() => useEditarRemetente(1), { wrapper });

    await waitFor(() =>
      expect(result.current.form.getValues("nome_assinante")).toBe("Ana Paula de Oliveira")
    );
    expect(fetchRemetenteByIdAction).toHaveBeenCalledWith(1);
    expect(result.current.form.formState.isDirty).toBe(false);
  });

  it("não busca sem id", () => {
    const { result } = renderHook(() => useEditarRemetente(null), { wrapper });

    expect(fetchRemetenteByIdAction).not.toHaveBeenCalled();
    expect(result.current.isLoadingRemetente).toBe(false);
  });

  it("avisa quando não consegue carregar o remetente", async () => {
    vi.mocked(fetchRemetenteByIdAction).mockResolvedValue({ success: false, error: "falhou" });

    renderHook(() => useEditarRemetente(1), { wrapper });

    await waitFor(() =>
      expect(errorMock).toHaveBeenCalledWith({
        title: "Erro!",
        description: "Não conseguimos carregar o remetente. Por favor, tente novamente.",
        clearPrevious: true,
      })
    );
  });

  it("salva, avisa com toast de sucesso, atualiza a listagem e volta para ela", async () => {
    vi.mocked(editarRemetenteAction).mockResolvedValue({ success: true, data: remetente });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => useEditarRemetente(1), { wrapper });

    await act(() =>
      result.current.onSubmitForm({ ...defaultValuesRemetente, ...campos, nome_assinante: "Beatriz" })
    );

    expect(editarRemetenteAction).toHaveBeenCalledWith(1, {
      ...campos,
      nome_assinante: "Beatriz",
      data_inicio: null,
      data_fim: null,
      motivo: null,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["get-remetentes"] });
    expect(successMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "As alterações foram salvas.",
    });
    expect(pushMock).toHaveBeenCalledWith(URL_LISTAGEM_REMETENTES);
  });

  it("mostra o toast de erro e marca os campos inválidos", async () => {
    vi.mocked(editarRemetenteAction).mockResolvedValue({
      success: false,
      error: "Request failed",
      errosCampos: { cargo: "Campo obrigatório.", data_fim: "A data final não pode estar no passado." },
    });
    const { result } = renderHook(() => useEditarRemetente(1), { wrapper });
    await waitFor(() => expect(result.current.isLoadingRemetente).toBe(false));
    await waitFor(() => expect(result.current.form.getValues("cargo")).toBe(campos.cargo));

    await act(() => result.current.onSubmitForm({ ...defaultValuesRemetente, ...campos }));

    expect(errorMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: MENSAGEM_ERRO,
      clearPrevious: true,
    });
    expect(result.current.form.getFieldState("cargo").error?.message).toBe("Campo obrigatório.");
    expect(result.current.form.getFieldState("periodo").error?.message).toBe(
      "A data final não pode estar no passado."
    );
    expect(pushMock).not.toHaveBeenCalled();
    expect(successMock).not.toHaveBeenCalled();
  });

  it("mostra o toast de erro quando a requisição falha", async () => {
    vi.mocked(editarRemetenteAction).mockRejectedValue(new Error("rede"));
    const { result } = renderHook(() => useEditarRemetente(1), { wrapper });

    await act(() => result.current.onSubmitForm({ ...defaultValuesRemetente, ...campos }));

    expect(errorMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Erro!", description: MENSAGEM_ERRO })
    );
  });

  it("não salva sem id", async () => {
    const { result } = renderHook(() => useEditarRemetente(null), { wrapper });

    await act(() => result.current.onSubmitForm(defaultValuesRemetente));

    expect(editarRemetenteAction).not.toHaveBeenCalled();
  });
});
