import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useModalSelecaoDeCargo, defaultValuesSelecaoDeCargo } from "./useModalSelecaoDeCargo";

const { useBuscarCargosBaseMock, notifyErrorMock } = vi.hoisted(() => ({
  useBuscarCargosBaseMock: vi.fn(),
  notifyErrorMock: vi.fn(),
}));

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ error: notifyErrorMock }),
}));

vi.mock("./useBuscarCargosBase", () => ({
  useBuscarCargosBase: useBuscarCargosBaseMock,
}));

const cargos = [
  { codigoCargo: 3360, nomeCargo: "DIRETOR DE ESCOLA" },
  { codigoCargo: 3379, nomeCargo: "COORDENADOR PEDAGOGICO" },
];

describe("useModalSelecaoDeCargo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuscarCargosBaseMock.mockReturnValue({
      data: cargos,
      isLoading: false,
      isError: false,
    });
  });

  it("inicia com o formulário vazio e sem estado pendente", () => {
    const { result } = renderHook(() => useModalSelecaoDeCargo());

    expect(result.current.filterForm.getValues()).toEqual(defaultValuesSelecaoDeCargo);
    expect(result.current.isPending).toBe(false);
    expect(result.current.cargosOpcoes).toEqual(cargos);
    expect(result.current.isLoadingCargos).toBe(false);
  });

  it("entrega a seleção e o cargo encontrado para o consumidor e fecha o modal", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(() => useModalSelecaoDeCargo({ onConfirm, onClose }));

    act(() => {
      result.current.onSubmitFilterForm({ codigo_cargo: "3360" });
    });

    expect(onConfirm).toHaveBeenCalledWith({ codigo_cargo: "3360" }, cargos[0]);
    expect(onConfirm.mock.invocationCallOrder[0]).toBeLessThan(
      onClose.mock.invocationCallOrder[0],
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("envia cargo indefinido quando o código não está na lista", () => {
    const onConfirm = vi.fn();

    const { result } = renderHook(() => useModalSelecaoDeCargo({ onConfirm }));

    act(() => {
      result.current.onSubmitFilterForm({ codigo_cargo: "9999" });
    });

    expect(onConfirm).toHaveBeenCalledWith({ codigo_cargo: "9999" }, undefined);
  });

  it("não quebra quando nenhum callback é informado", () => {
    const { result } = renderHook(() => useModalSelecaoDeCargo());

    expect(() => {
      act(() => {
        result.current.onSubmitFilterForm({ codigo_cargo: "3360" });
      });
    }).not.toThrow();
  });

  it("notifica erro quando a busca dos cargos falha", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: [],
      isLoading: false,
      isError: true,
    });

    renderHook(() => useModalSelecaoDeCargo());

    expect(notifyErrorMock).toHaveBeenCalledWith({
      title: "Erro ao buscar os cargos, por favor, tente novamente mais tarde!",
      clearPrevious: true,
    });
  });

  it("não notifica erro quando a busca dos cargos está saudável", () => {
    renderHook(() => useModalSelecaoDeCargo());

    expect(notifyErrorMock).not.toHaveBeenCalled();
  });
});
