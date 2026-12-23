import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MSG_UNIDADE_JA_CADASTRADA, useModalSelecaoDeUnidadeEol } from "./useModalSelecaoDeUnidadeEol";
import { getDREs, getUEs } from "@/actions/unidades";
import { fetchUnidadesGestaoAction } from "@/actions/unidades-gestao";

const { notifyErrorMock } = vi.hoisted(() => ({ notifyErrorMock: vi.fn() }));

vi.mock("@/actions/unidades", () => ({ getDREs: vi.fn(), getUEs: vi.fn() }));
vi.mock("@/actions/unidades-gestao", () => ({ fetchUnidadesGestaoAction: vi.fn() }));
vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ error: notifyErrorMock }),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const pagina = (count: number) => ({ success: true as const, data: { count, next: null, previous: null, results: [] } });

describe("useModalSelecaoDeUnidadeEol", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDREs).mockResolvedValue([{ codigoDRE: "108100", nomeDRE: "BUTANTA", siglaDRE: "BT" }]);
    vi.mocked(getUEs).mockResolvedValue([{ codigoEscola: "090450", nomeEscola: "PROF JOAO", siglaTipoEscola: "EMEF" }]);
    vi.mocked(fetchUnidadesGestaoAction).mockResolvedValue(pagina(0));
  });

  it("lista as DREs e, após escolher a DRE, as UEs", async () => {
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol(), { wrapper });

    await waitFor(() => expect(result.current.dresOpcoes).toEqual([{ value: "108100", label: "BT - BUTANTA" }]));
    expect(getUEs).not.toHaveBeenCalled();

    act(() => result.current.form.setValue("codigo_dre", "108100"));

    await waitFor(() => expect(result.current.uesOpcoes).toEqual([{ value: "090450", label: "EMEF - PROF JOAO" }]));
    expect(getUEs).toHaveBeenCalledWith("108100", undefined);
  });

  it("limpa a UE ao trocar a DRE", () => {
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol(), { wrapper });

    act(() => {
      result.current.form.setValue("codigo_ue", "090450");
      result.current.onChangeDre();
    });

    expect(result.current.form.getValues("codigo_ue")).toBe("");
  });

  it("confirma e fecha quando a unidade ainda não está cadastrada", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol({ onConfirm, onClose }), { wrapper });

    await act(() => result.current.onSubmitForm({ codigo_dre: "108100", codigo_ue: "090450" }));

    expect(fetchUnidadesGestaoAction).toHaveBeenCalledWith({ codigo_ue: "090450" });
    expect(onConfirm).toHaveBeenCalledWith({ codigo_dre: "108100", codigo_ue: "090450" });
    expect(onClose).toHaveBeenCalled();
    expect(result.current.isVerificando).toBe(false);
  });

  it("segue mesmo se a verificação de duplicidade falhar", async () => {
    vi.mocked(fetchUnidadesGestaoAction).mockResolvedValue({ success: false, error: "falhou" });
    const onConfirm = vi.fn();
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol({ onConfirm }), { wrapper });

    await act(() => result.current.onSubmitForm({ codigo_dre: "108100", codigo_ue: "090450" }));

    expect(onConfirm).toHaveBeenCalled();
  });

  it("marca erro e não confirma quando a unidade já está cadastrada", async () => {
    vi.mocked(fetchUnidadesGestaoAction).mockResolvedValue(pagina(1));
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol({ onConfirm, onClose }), { wrapper });

    await act(() => result.current.onSubmitForm({ codigo_dre: "108100", codigo_ue: "090450" }));

    expect(result.current.form.getFieldState("codigo_ue").error?.message).toBe(MSG_UNIDADE_JA_CADASTRADA);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("limpa o formulário ao fechar", () => {
    const { result } = renderHook(() => useModalSelecaoDeUnidadeEol(), { wrapper });

    act(() => {
      result.current.form.setValue("codigo_dre", "108100");
      result.current.handleClose();
    });

    expect(result.current.form.getValues("codigo_dre")).toBe("");
  });

  it("notifica quando o EOL falha", async () => {
    vi.mocked(getDREs).mockRejectedValue(new Error("Não foi possível buscar as DREs"));
    renderHook(() => useModalSelecaoDeUnidadeEol(), { wrapper });

    await waitFor(() =>
      expect(notifyErrorMock).toHaveBeenCalledWith({
        title: "Erro ao buscar as unidades no EOL, por favor, tente novamente mais tarde!",
        clearPrevious: true,
      })
    );
  });
});
